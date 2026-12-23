import json
import logging
import time
from collections import deque

from channels.db import database_sync_to_async

from core.consumers import UserConsumer
from core.exceptions import DomainError

from . import services
from .models import MAX_MESSAGE_LENGTH, Chat

logger = logging.getLogger(__name__)

CLOSE_FORBIDDEN = 4003

MESSAGES_PER_MINUTE = 60


class ChatConsumer(UserConsumer):
    """Real-time part of a chat.

    Client -> server: {"type": "message", "message", "temp_id"}, {"type": "read", "message_ids"},
    {"type": "read_all"}, {"type": "ping"}.
    Server -> client: "chat_message", "messages_read", "error", "pong".
    """

    async def connect_user(self):
        chat_id = self.scope['url_route']['kwargs']['chat_id']
        self.chat = await Chat.objects.filter(pk=chat_id, participants=self.user).afirst()
        if self.chat is None:
            await self.reject(CLOSE_FORBIDDEN)
            return

        await self.join(services.group_name(chat_id))
        self.sent_at = deque(maxlen=MESSAGES_PER_MINUTE)
        await self.accept()

    async def receive(self, text_data=None, bytes_data=None, **kwargs):
        try:
            content = json.loads(text_data or '')
        except json.JSONDecodeError:
            content = None
        if not isinstance(content, dict):
            await self.send_error('Invalid message format.')
            return

        handler = {
            'message': self.handle_message,
            'read': self.handle_read,
            'read_all': self.handle_read_all,
            'ping': self.handle_ping,
        }.get(content.get('type'))
        if handler:
            await handler(content)
        else:
            await self.send_error('Unknown message type.')

    async def handle_ping(self, content):
        await self.send_json({'type': 'pong'})

    async def handle_message(self, content):
        text, temp_id = content.get('message'), content.get('temp_id')
        if not isinstance(text, str) or len(text) > MAX_MESSAGE_LENGTH:
            await self.send_error('Invalid message text.', temp_id)
            return
        if temp_id is not None and not (isinstance(temp_id, str) and len(temp_id) <= 36):
            await self.send_error('Invalid temp_id.')
            return
        if self._is_too_fast():
            await self.send_error("You're sending messages too fast. Wait a minute.", temp_id)
            return
        try:
            # The message comes back to the sender as a regular "chat_message" event.
            await database_sync_to_async(services.send_message)(self.chat, self.user, text, temp_id=temp_id)
        except DomainError as error:
            await self.send_error(error.message, temp_id)
        except Exception:
            logger.exception("Couldn't save a message in chat %s", self.chat.pk)
            await self.send_error("The message couldn't be saved.", temp_id)

    def _is_too_fast(self):
        now = time.monotonic()
        if len(self.sent_at) == MESSAGES_PER_MINUTE and now - self.sent_at[0] < 60:
            return True
        self.sent_at.append(now)
        return False

    async def handle_read(self, content):
        message_ids = content.get('message_ids')
        if not isinstance(message_ids, list) or not all(type(pk) is int for pk in message_ids):
            await self.send_error('message_ids must be a list of ids.')
            return
        await self._mark_as_read(message_ids)

    async def handle_read_all(self, content):
        await self._mark_as_read()

    async def _mark_as_read(self, message_ids=None):
        await database_sync_to_async(services.mark_messages_as_read)(self.chat.pk, self.user.pk, message_ids)

    async def send_error(self, error, temp_id=None):
        await self.send_json({'type': 'error', 'error': error, 'temp_id': temp_id})

    # --- Events from the channel layer ---

    async def chat_message(self, event):
        await self.send_json({'type': 'chat_message', 'message': event['message']})

    async def chat_read(self, event):
        await self.send_json({
            'type': 'messages_read', 'reader_id': event['reader_id'], 'message_ids': event['message_ids'],
        })
