import shutil
import tempfile
from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase


class ApiTestCase(APITestCase):
    """Isolated media directory and cache, web push and verification codes never leave the process."""

    @classmethod
    def setUpClass(cls):
        cls._media = tempfile.mkdtemp()
        cls._settings = override_settings(MEDIA_ROOT=cls._media)
        cls._settings.enable()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        cls._settings.disable()
        shutil.rmtree(cls._media, ignore_errors=True)

    def setUp(self):
        cache.clear()
        patcher = patch('notifications.services._send_push')
        patcher.start()
        self.addCleanup(patcher.stop)

    def login(self, user):
        self.client.force_authenticate(user)
