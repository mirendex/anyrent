from asgiref.sync import async_to_sync
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.layers import get_channel_layer

CLOSE_UNAUTHORIZED = 4001


def _session_group(user_id):
    return f'sessions_{user_id}'


def close_connections(user_id):
    """Close all WebSockets of the user. The devices that are still signed in connect again by themselves."""
    async_to_sync(get_channel_layer().group_send)(_session_group(user_id), {'type': 'session.revoked'})


class UserConsumer(AsyncJsonWebsocketConsumer):
    """Base of the consumers that work only for signed-in users."""

    async def connect(self):
        self.user = self.scope['user']
        if self.user.is_anonymous:
            await self.reject(CLOSE_UNAUTHORIZED)
            return
        await self.join(_session_group(self.user.pk))
        await self.connect_user()

    async def connect_user(self):
        raise NotImplementedError

    async def join(self, group):
        await self.channel_layer.group_add(group, self.channel_name)
        # Channels leaves these groups by itself when the connection is closed.
        self.groups.append(group)

    async def reject(self, code):
        # The browser sees a custom close code only if the connection was accepted first.
        await self.accept()
        await self.close(code=code)

    async def session_revoked(self, event):
        await self.close(code=CLOSE_UNAUTHORIZED)
