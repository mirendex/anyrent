import time
from unittest.mock import patch

from asgiref.sync import sync_to_async
from channels.testing import WebsocketCommunicator
from django.core.cache import cache
from django.test import TransactionTestCase, override_settings
from rest_framework_simplejwt.tokens import AccessToken

from config.asgi import websocket_application
from items.models import Item
from messaging.models import Chat, Message
from messaging.services import mark_messages_as_read, open_item_chat, send_message
from notifications.models import Notification
from users.services import set_password

from .base import ApiTestCase
from .factories import image_file, make_booking, make_item, make_user, pdf_file


class ChatTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.owner, self.renter = make_user('Ben'), make_user('Anna')
        self.item = make_item(self.owner)
        self.login(self.renter)

    def open_chat(self, recipient=None, item=None):
        return self.client.post('/api/v1/chats/', {
            'item': (item or self.item).pk, 'recipient': (recipient or self.owner).pk,
        })

    def test_chat_is_created_once(self):
        first, second = self.open_chat(), self.open_chat()
        self.assertEqual((first.status_code, second.status_code), (201, 200))
        self.assertEqual(first.data['id'], second.data['id'])
        self.assertEqual(first.data['other_participant']['first_name'], 'Ben')
        self.assertIsNone(first.data['last_message_details'])

    def test_restrictions(self):
        self.assertEqual(self.open_chat(self.renter).data['code'], 'self_chat_creation')
        self.assertEqual(self.open_chat(make_user()).data['code'], 'recipient_not_owner')

    def test_owner_can_write_only_to_interested_users(self):
        self.login(self.owner)
        self.assertEqual(self.open_chat(self.renter).data['code'], 'no_contact')
        make_booking(self.renter, self.item)
        self.assertEqual(self.open_chat(self.renter).status_code, 201)

    def test_hidden_listing(self):
        Item.objects.update(is_published=False)
        self.assertEqual(self.open_chat().data['code'], 'item_not_found')
        make_booking(self.renter, self.item)
        self.assertEqual(self.open_chat().status_code, 201)

    def test_chat_list(self):
        chat = self.open_chat().data
        self.client.post(f"/api/v1/chats/{chat['id']}/messages/", {'content': 'First'})
        self.client.post(f"/api/v1/chats/{chat['id']}/messages/", {'content': 'Second'})
        self.login(self.owner)
        details = self.client.get('/api/v1/chats/').data[0]['last_message_details']
        self.assertEqual((details['content'], details['is_unread']), ('Second', True))
        self.login(make_user())
        self.assertEqual(self.client.get('/api/v1/chats/').data, [])
        self.assertEqual(self.client.get(f"/api/v1/chats/{chat['id']}/messages/").status_code, 404)


class MessageTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.owner, self.renter = make_user('Ben'), make_user('Anna')
        self.chat, _ = open_item_chat(self.renter, self.owner.pk, make_item(self.owner).pk)
        self.url = f'/api/v1/chats/{self.chat.pk}/messages/'
        self.login(self.renter)

    def test_text(self):
        response = self.client.post(self.url, {'content': 'Hello', 'temp_id': 'abc'})
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual((response.data['content'], response.data['temp_id']), ('Hello', 'abc'))

    def test_repeated_temp_id_does_not_create_a_duplicate(self):
        for _ in range(2):
            self.client.post(self.url, {'content': 'Hello', 'temp_id': 'abc'})
        self.assertEqual(Message.objects.count(), 1)
        self.login(self.owner)
        self.assertEqual(self.client.post(self.url, {'content': 'Reply', 'temp_id': 'abc'}).data['content'], 'Reply')

    def test_attachments(self):
        image = self.client.post(self.url, {'attachment': image_file(size=(3000, 1500))}, format='multipart')
        self.assertEqual(image.status_code, 201, image.data)
        self.assertTrue(image.data['attachment_mime_type'].startswith('image/'))
        pdf = self.client.post(self.url, {'attachment': pdf_file()}, format='multipart')
        self.assertEqual(pdf.data['attachment_filename'], 'contract.pdf')

    def test_attachment_is_available_only_by_a_temporary_link(self):
        url = self.client.post(self.url, {'attachment': pdf_file()}, format='multipart').data['attachment_url']
        file = Message.objects.get().attachment
        self.assertNotIn('contract', file.name)
        self.client.logout()

        response = self.client.get(url)
        self.assertEqual(response['X-Accel-Redirect'], file.url)
        self.assertEqual(response['Content-Type'], 'application/pdf')
        self.assertIn('contract.pdf', response['Content-Disposition'])
        with override_settings(DEBUG=True):
            self.assertEqual(b''.join(self.client.get(url)), b'%PDF-1.4 test')

        self.assertEqual(self.client.get(f'{url[:-3]}xx/').status_code, 404)
        with patch('messaging.attachments.time.time', return_value=time.time() + 3 * 24 * 60 * 60):
            self.assertEqual(self.client.get(url).status_code, 404)

    def test_invalid_messages(self):
        for data in ({}, {'content': '  '}, {'content': 'a' * 5001}, {'attachment': pdf_file(content=b'<html>')}):
            with self.subTest(data):
                self.assertEqual(self.client.post(self.url, data, format='multipart').status_code, 400)

    def test_one_notification_per_chat(self):
        for text in ('One', 'Two', 'Three'):
            send_message(self.chat, self.renter, text)
        notification = Notification.objects.get(recipient=self.owner)
        self.assertEqual(notification.title, '3 new messages from Anna')
        self.assertEqual(notification.data['url'], f'/messages/{self.chat.pk}')

    def test_notification_is_read_together_with_the_messages(self):
        message = send_message(self.chat, self.renter, 'One')
        send_message(self.chat, self.renter, 'Two')
        mark_messages_as_read(self.chat.pk, self.owner.pk, [message.pk])
        self.assertFalse(Notification.objects.get(recipient=self.owner).is_read)
        mark_messages_as_read(self.chat.pk, self.owner.pk)
        self.assertTrue(Notification.objects.get(recipient=self.owner).is_read)


class SupportChatTests(ApiTestCase):
    def test_not_configured(self):
        self.login(make_user())
        self.assertEqual(self.client.get('/api/v1/support-chat/').status_code, 503)

    def test_support_chat_has_its_own_page(self):
        user, support = make_user('Anna'), make_user('Support', is_staff=True)
        with override_settings(SUPPORT_USER_ID=support.pk):
            self.login(user)
            chat = self.client.get('/api/v1/support-chat/').data
            self.assertEqual(chat['other_participant']['id'], support.pk)
            self.assertEqual(self.client.get('/api/v1/support-chat/').data['id'], chat['id'])
            self.assertEqual(self.client.get('/api/v1/chats/').data, [])
            send_message(Chat.objects.get(), support, 'How can I help?')
            self.assertEqual(Notification.objects.get(recipient=user).data['url'], '/support')
            self.login(support)
            self.assertEqual(len(self.client.get('/api/v1/chats/').data), 1)


class WebSocketTests(TransactionTestCase):
    def setUp(self):
        cache.clear()
        self.owner, self.renter = make_user('Ben'), make_user('Anna')
        self.chat, _ = open_item_chat(self.renter, self.owner.pk, make_item(self.owner).pk)

    async def connect(self, user, path=None, origin=b'http://testserver'):
        token = f'?token={AccessToken.for_user(user)}' if user else ''
        socket = WebsocketCommunicator(
            websocket_application, f'{path or f"/ws/chat/{self.chat.pk}/"}{token}', headers=[(b'origin', origin)],
        )
        self.connected, _ = await socket.connect()
        return socket

    async def assertClosed(self, socket, code):
        self.assertEqual(await socket.receive_output(), {'type': 'websocket.close', 'code': code})

    async def test_dialog(self):
        owner, renter = await self.connect(self.owner), await self.connect(self.renter)
        await renter.send_json_to({'type': 'message', 'message': 'Hello', 'temp_id': 't1'})
        for socket in (owner, renter):
            event = await socket.receive_json_from()
            self.assertEqual(event['type'], 'chat_message')
            self.assertEqual((event['message']['content'], event['message']['temp_id']), ('Hello', 't1'))

        await owner.send_json_to({'type': 'read', 'message_ids': [event['message']['id']]})
        for socket in (owner, renter):
            read = await socket.receive_json_from()
            self.assertEqual((read['type'], read['reader_id']), ('messages_read', self.owner.pk))
        await owner.disconnect()
        await renter.disconnect()

    async def test_message_sent_through_the_api_reaches_the_other_side(self):
        owner = await self.connect(self.owner)
        await sync_to_async(send_message)(self.chat, self.renter, 'From the API')
        self.assertEqual((await owner.receive_json_from())['message']['content'], 'From the API')
        await owner.disconnect()

    async def test_messages_are_read_when_the_client_says_so(self):
        await sync_to_async(send_message)(self.chat, self.renter, 'Hello')
        owner = await self.connect(self.owner)
        self.assertFalse((await Message.objects.aget()).is_read)
        await owner.send_json_to({'type': 'read_all'})
        self.assertEqual((await owner.receive_json_from())['type'], 'messages_read')
        self.assertTrue((await Message.objects.aget()).is_read)
        await owner.disconnect()

    async def test_new_password_closes_open_connections(self):
        sockets = [await self.connect(self.renter, path) for path in (None, '/ws/notifications/')]
        await sockets[1].receive_json_from()
        await sync_to_async(set_password)(self.renter, 'An0ther-password')
        for socket in sockets:
            await self.assertClosed(socket, 4001)

    async def test_blocked_user_cannot_write_through_an_open_connection(self):
        socket = await self.connect(self.renter)
        self.renter.is_active = False
        await self.renter.asave()
        await socket.send_json_to({'type': 'message', 'message': 'Hello', 'temp_id': 't1'})
        self.assertEqual((await socket.receive_json_from())['type'], 'error')
        self.assertFalse(await Message.objects.aexists())
        await socket.disconnect()

    @patch('messaging.consumers.MESSAGES_PER_MINUTE', 1)
    async def test_flood(self):
        socket = await self.connect(self.renter)
        for number, expected in enumerate(('chat_message', 'error')):
            await socket.send_json_to({'type': 'message', 'message': 'Hello', 'temp_id': f't{number}'})
            self.assertEqual((await socket.receive_json_from())['type'], expected)
        await socket.disconnect()

    async def test_malformed_input(self):
        socket = await self.connect(self.renter)
        await socket.send_to(text_data='not json')
        self.assertEqual((await socket.receive_json_from())['type'], 'error')
        for content in (
            [], {'type': 'unknown'}, {'type': 'message', 'message': 1}, {'type': 'read', 'message_ids': 'x'},
        ):
            await socket.send_json_to(content)
            self.assertEqual((await socket.receive_json_from())['type'], 'error')
        await socket.send_json_to({'type': 'message', 'message': '  ', 'temp_id': 't2'})
        self.assertEqual((await socket.receive_json_from())['temp_id'], 't2')
        await socket.send_json_to({'type': 'ping'})
        self.assertEqual((await socket.receive_json_from())['type'], 'pong')
        await socket.disconnect()

    async def test_access(self):
        await self.assertClosed(await self.connect(None), 4001)
        stranger = await sync_to_async(make_user)()
        await self.assertClosed(await self.connect(stranger), 4003)
        await self.connect(self.owner, origin=b'https://example.org')
        self.assertFalse(self.connected)

    async def test_notifications(self):
        socket = await self.connect(self.owner, '/ws/notifications/')
        self.assertEqual((await socket.receive_json_from())['type'], 'unread_count')
        await sync_to_async(send_message)(self.chat, self.renter, 'Hello')
        event = await socket.receive_json_from()
        self.assertEqual(event['type'], 'new_notification')
        self.assertEqual(event['notification']['message'], 'Hello')
        await socket.disconnect()
