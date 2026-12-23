from channels.db import database_sync_to_async

from core.consumers import UserConsumer

from . import services


class NotificationConsumer(UserConsumer):
    """Pushes new notifications and the unread counter to every open tab of the user."""

    async def connect_user(self):
        await self.join(services.group_name(self.user.pk))
        await self.accept()
        await self.send_unread_count()

    async def receive_json(self, content, **kwargs):
        """The socket is one-way: the client reads and updates notifications through the REST API."""

    async def notification_new(self, event):
        await self.send_json({'type': 'new_notification', 'notification': event['notification']})
        await self.send_unread_count()

    async def notification_unread_count(self, event):
        await self.send_unread_count()

    async def send_unread_count(self):
        count = await database_sync_to_async(services.unread_count)(self.user.pk)
        await self.send_json({'type': 'unread_count', 'count': count})
