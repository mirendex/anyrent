from urllib.parse import urlparse

from rest_framework import serializers

from .models import PushSubscription

# The server sends requests to the endpoint, so only known push services are allowed (SSRF protection).
ALLOWED_PUSH_HOSTS = (
    'fcm.googleapis.com',
    'push.services.mozilla.com',
    'push.apple.com',
    'notify.windows.com',
    'push.microsoft.com',
)


def is_allowed_endpoint(url):
    parsed = urlparse(url)
    host = (parsed.hostname or '').rstrip('.')
    return (
        parsed.scheme == 'https'
        and not parsed.username
        and not parsed.password
        and any(host == allowed or host.endswith(f'.{allowed}') for allowed in ALLOWED_PUSH_HOSTS)
    )


class PushSubscriptionSerializer(serializers.ModelSerializer):
    # Declared without the unique validator: a repeated subscription updates the existing one.
    endpoint = serializers.URLField(max_length=512)

    class Meta:
        model = PushSubscription
        fields = ['id', 'endpoint', 'p256dh', 'auth', 'browser']

    def validate_endpoint(self, value):
        if not is_allowed_endpoint(value):
            raise serializers.ValidationError("This push service isn't supported.")
        return value

    def create(self, validated_data):
        # The same browser may be used by another account now, so the owner is updated as well.
        endpoint = validated_data.pop('endpoint')
        return PushSubscription.objects.update_or_create(endpoint=endpoint, defaults=validated_data)[0]


class EndpointSerializer(serializers.Serializer):
    endpoint = serializers.CharField(max_length=512)
