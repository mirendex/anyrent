from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.db.models import Q
from django.utils import timezone
from imagekit.models import ImageSpecField
from imagekit.processors import ResizeToFill, ResizeToFit

from core.media import RandomFileName
from core.models import City

from .phone import normalize_phone


class CustomUserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, phone_number, password, **extra_fields):
        if not phone_number:
            raise ValueError('The phone number must be set')
        user = self.model(phone_number=normalize_phone(phone_number), **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, phone_number, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        return self._create_user(phone_number, password, **extra_fields)

    def create_superuser(self, phone_number, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self._create_user(phone_number, password, **extra_fields)


class CustomUser(AbstractBaseUser, PermissionsMixin):
    """A user signs in with a phone number. Deleted accounts are anonymized and kept (see users.services)."""

    phone_number = models.CharField(max_length=20, unique=True)
    email = models.EmailField(unique=True, blank=True, null=True)
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(default=timezone.now)
    last_seen = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True, editable=False, db_index=True)

    USERNAME_FIELD = 'phone_number'
    REQUIRED_FIELDS = []

    objects = CustomUserManager()

    class Meta:
        verbose_name = "user"
        verbose_name_plural = "users"

    def __str__(self):
        return f"{self.phone_number} (deleted)" if self.deleted_at else self.phone_number

    @property
    def display_name(self):
        if self.deleted_at:
            return 'Deleted user'
        return self.profile.first_name or 'User'

    def completed_deals_count(self):
        from bookings.models import BookingRequest

        return BookingRequest.objects.filter(
            Q(requester=self) | Q(item__owner=self),
            status=BookingRequest.Status.COMPLETED,
        ).count()

    def active_listings_count(self):
        return self.items.filter(is_published=True).count()


class UserProfile(models.Model):
    """Created together with the user (see users.signals)."""

    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='profile')
    first_name = models.CharField(max_length=255, blank=True)
    last_name = models.CharField(max_length=255, blank=True)
    bio = models.TextField(blank=True)
    city = models.ForeignKey(City, on_delete=models.SET_NULL, null=True, blank=True, related_name='profiles')
    is_verified = models.BooleanField(default=False)

    profile_picture = models.ImageField(upload_to=RandomFileName('profile_pics'), null=True, blank=True)
    avatar_thumbnail = ImageSpecField(
        source='profile_picture', processors=[ResizeToFill(300, 300)], format='JPEG', options={'quality': 75},
    )
    avatar_medium = ImageSpecField(
        source='profile_picture', processors=[ResizeToFit(500, 500)], format='JPEG', options={'quality': 85},
    )

    class Meta:
        verbose_name = "user profile"
        verbose_name_plural = "user profiles"

    def __str__(self):
        return str(self.user)
