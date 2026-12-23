import json
import logging

import requests
from django.conf import settings
from pywebpush import WebPushException, webpush

from .models import PushSubscription

logger = logging.getLogger(__name__)

SUBSCRIPTION_IS_GONE = {404, 410}


def send_push(user_id, payload):
    if not (settings.WEBPUSH_VAPID_PRIVATE_KEY and settings.WEBPUSH_VAPID_ADMIN_EMAIL):
        return
    for subscription in PushSubscription.objects.filter(user_id=user_id):
        try:
            webpush(
                subscription_info={
                    'endpoint': subscription.endpoint,
                    'keys': {'p256dh': subscription.p256dh, 'auth': subscription.auth},
                },
                data=json.dumps(payload),
                vapid_private_key=settings.WEBPUSH_VAPID_PRIVATE_KEY,
                vapid_claims={'sub': settings.WEBPUSH_VAPID_ADMIN_EMAIL},
                timeout=10,
            )
        except WebPushException as error:
            # `error.response` is falsy for 4xx answers, so it has to be compared with None.
            if error.response is not None and error.response.status_code in SUBSCRIPTION_IS_GONE:
                subscription.delete()
            else:
                logger.warning('Push to subscription %s failed: %s', subscription.pk, error)
        except (requests.RequestException, ValueError) as error:  # ValueError: the keys are malformed
            logger.warning('Push to subscription %s failed: %s', subscription.pk, error)
