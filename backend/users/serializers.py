from axes.handlers.proxy import AxesProxyHandler
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg, Count, Q
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from core.images import compress_image
from core.media import media_url
from core.models import City
from core.serializers import CitySerializer
from core.validators import validate_image_upload

from .models import UserProfile
from .phone import normalize_phone

User = get_user_model()


class PhoneNumberField(serializers.CharField):
    """Accepts any common notation of an international number, returns the stored one."""

    def __init__(self, **kwargs):
        super().__init__(max_length=20, **kwargs)

    def to_internal_value(self, data):
        try:
            return normalize_phone(super().to_internal_value(data))
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages) from error


class CodeField(serializers.RegexField):
    def __init__(self, **kwargs):
        super().__init__(
            r'^\d{6}$', error_messages={'invalid': 'The code has 6 digits.'}, **kwargs,
        )


class RegistrationSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=20)
    password = serializers.CharField(write_only=True)
    first_name = serializers.CharField(max_length=255, required=False, allow_blank=True)


class RegistrationConfirmSerializer(serializers.Serializer):
    code = CodeField()


class LoginSerializer(TokenObtainPairSerializer):
    default_error_messages = {'no_active_account': 'Wrong phone number or password.'}

    def validate(self, attrs):
        if AxesProxyHandler.is_locked(self.context['request'], attrs):
            raise PermissionDenied(
                'Too many failed attempts. The account is temporarily locked. Try again later.',
                code='account_locked',
            )
        data = super().validate(attrs)
        return {**data, 'user_id': self.user.id, 'phone_number': self.user.phone_number}


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'phone_number', 'email', 'deleted_at')
        read_only_fields = ('phone_number', 'deleted_at')

    def validate_email(self, value):
        # The column is unique, so several users cannot have an empty string there.
        return value or None


class UserProfileSerializer(serializers.ModelSerializer):
    """The profile as its owner sees it."""

    user = UserSerializer(read_only=True)
    city = CitySerializer(read_only=True)
    city_id = serializers.PrimaryKeyRelatedField(
        queryset=City.objects.all(), source='city', write_only=True, required=False, allow_null=True,
    )
    avatar_url = serializers.SerializerMethodField()
    avatar_thumbnail_url = serializers.SerializerMethodField()
    avatar_medium_url = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = [
            'id', 'user', 'first_name', 'last_name', 'bio', 'city', 'city_id', 'is_verified',
            'profile_picture', 'avatar_url', 'avatar_thumbnail_url', 'avatar_medium_url',
        ]
        read_only_fields = ['is_verified']
        extra_kwargs = {'profile_picture': {'validators': [validate_image_upload]}}

    def validate_profile_picture(self, picture):
        return compress_image(picture, max_side=1024, quality=85) if picture else picture

    def get_avatar_url(self, profile):
        return media_url(profile.profile_picture)

    def get_avatar_thumbnail_url(self, profile):
        return media_url(profile.avatar_thumbnail)

    def get_avatar_medium_url(self, profile):
        return media_url(profile.avatar_medium)


class UserSummarySerializer(serializers.ModelSerializer):
    """Name and avatar of the other side: used inside chats, bookings, reviews and notifications."""

    first_name = serializers.CharField(source='display_name')
    avatar_thumbnail_url = serializers.SerializerMethodField()
    avatar_medium_url = serializers.SerializerMethodField()
    is_deleted = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'first_name', 'avatar_thumbnail_url', 'avatar_medium_url', 'is_deleted']

    def get_avatar_thumbnail_url(self, user):
        return media_url(user.profile.avatar_thumbnail)

    def get_avatar_medium_url(self, user):
        return media_url(user.profile.avatar_medium)

    def get_is_deleted(self, user):
        return user.deleted_at is not None


class PublicUserProfileSerializer(UserSummarySerializer):
    """Everything other visitors can see on a profile page."""

    date_joined = serializers.DateTimeField(format='%Y-%m-%d')
    city = CitySerializer(source='profile.city', allow_null=True)
    bio = serializers.CharField(source='profile.bio')
    total_transactions = serializers.IntegerField(source='completed_deals_count')
    active_listings_count = serializers.IntegerField()

    class Meta(UserSummarySerializer.Meta):
        fields = [
            *UserSummarySerializer.Meta.fields,
            'date_joined', 'last_seen', 'city', 'bio', 'total_transactions', 'active_listings_count',
        ]
        read_only_fields = fields

    def to_representation(self, user):
        rating = user.received_reviews.aggregate(
            average=Avg('rating', filter=Q(status='published')),
            count=Count('id', filter=Q(status='published')),
        )
        return {
            **super().to_representation(user),
            'average_rating': round(rating['average'] or 0, 1),
            'reviews_count': rating['count'],
        }


class PasswordResetRequestSerializer(serializers.Serializer):
    phone_number = PhoneNumberField()

    def validate_phone_number(self, value):
        if not User.objects.filter(phone_number=value).exists():
            raise serializers.ValidationError("There's no account with this phone number.")
        return value


class PasswordResetVerifySerializer(serializers.Serializer):
    phone_number = PhoneNumberField()
    code = CodeField()


def _check_password(password, user, field):
    try:
        validate_password(password, user=user)
    except DjangoValidationError as error:
        raise serializers.ValidationError({field: error.messages}) from error


class PasswordResetSetSerializer(PasswordResetVerifySerializer):
    new_password1 = serializers.CharField(write_only=True)
    new_password2 = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs['new_password1'] != attrs['new_password2']:
            raise serializers.ValidationError({'new_password2': "The passwords don't match."})
        user = User.objects.filter(phone_number=attrs['phone_number']).first()
        if user is None:
            raise serializers.ValidationError({'phone_number': "There's no account with this phone number."})
        _check_password(attrs['new_password1'], user, 'new_password1')
        return attrs


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField()
    new_password = serializers.CharField()
    new_password_confirm = serializers.CharField()

    def validate_current_password(self, value):
        if not self.context['request'].user.check_password(value):
            raise serializers.ValidationError('The current password is wrong.')
        return value

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': "The passwords don't match."})
        _check_password(attrs['new_password'], self.context['request'].user, 'new_password')
        return attrs


class AccountDeleteSerializer(serializers.Serializer):
    password = serializers.CharField()
