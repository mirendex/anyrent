import json
from datetime import datetime, time, timedelta
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files import File
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from django.utils.timezone import make_aware

from bookings.models import BookingRequest
from bookings.pricing import get_price_details
from core.models import City, District
from faq.models import FAQCategory, FAQItem
from items.models import Category, Item, ItemImage, Subcategory
from messaging.models import Chat, Message
from moderation.findings import Finding, FindingType, Report
from moderation.models import ListingCheck
from moderation.services import get_fingerprint
from notifications.models import Notification
from notifications.services import notify_booking, notify_new_message
from reviews.models import Review

DATA_DIR = Path(__file__).resolve().parents[2] / 'data'
PASSWORD = 'demo-password'
ADMIN_PHONE = '12125550100'

User = get_user_model()


class Command(BaseCommand):
    help = 'Fill an empty database with demo users, listings, bookings, reviews and chats.'

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('Demo accounts have a well-known password, so the command works only with DEBUG=True.')
        if User.objects.exists() or Item.objects.exists():
            raise CommandError('The database is not empty.')

        demo = json.loads((DATA_DIR / 'demo.json').read_text(encoding='utf-8'))
        call_command('load_cities', stdout=self.stdout)
        users = [self.create_user(data) for data in demo['users']]
        self.create_categories(demo['categories'])
        # The number of views decides the order on the home page.
        items = {
            data['id']: self.create_item(users, data, views=number * 7)
            for number, data in enumerate(demo['items'], start=1)
        }
        self.create_faq(demo['faq'])
        for data in demo['bookings']:
            self.create_booking(users, items, data)
        for data in demo['chats']:
            self.create_chat(users, items, data)
        User.objects.create_superuser(ADMIN_PHONE, PASSWORD)

        phones = ', '.join(user.phone_number for user in users)
        self.stdout.write(self.style.SUCCESS(f'Done. Users: {phones}. Admin: {ADMIN_PHONE}. Password: {PASSWORD}'))

    def create_user(self, data):
        joined = make_aware(datetime.fromisoformat(data['joined']))
        user = User.objects.create_user(data['phone'], PASSWORD, date_joined=joined)
        user.profile.first_name = data['first_name']
        user.profile.bio = data['bio']
        user.profile.city = City.objects.get(name=data['city'])
        user.profile.save()
        return user

    def open_image(self, name):
        return File((DATA_DIR / 'demo_images' / f'{name}.webp').open('rb'), name=f'{name}.webp')

    def create_categories(self, categories):
        for order, data in enumerate(categories):
            with self.open_image(data['image']) as image:
                category = Category.objects.create(name=data['name'], order=order, image=image)
            for name, image_name in data['subcategories']:
                with self.open_image(image_name) as image:
                    Subcategory.objects.create(category=category, name=name, image=image)

    def create_item(self, users, data, views):
        owner = users[data['owner']]
        city = owner.profile.city
        subcategory = Subcategory.objects.get(name=data['subcategory'])
        price_per_day, price_per_week, price_per_month = data['price']
        item = Item.objects.create(
            owner=owner,
            name=data['name'],
            description=data['description'],
            category=subcategory.category,
            subcategory=subcategory,
            price_per_day=price_per_day,
            price_per_week=price_per_week,
            price_per_month=price_per_month,
            deposit=data['deposit'],
            city=city,
            views=0 if 'check' in data else views,
            is_published='check' not in data,
            district=District.objects.filter(city=city, name=data['district']).first(),
        )
        for order, name in enumerate(data['images']):
            with self.open_image(name) as image:
                ItemImage.objects.create(item=item, image=image, order=order)
        if 'check' in data:
            findings = [Finding(FindingType(kind), detail) for kind, detail in data['check']['findings']]
            ListingCheck.objects.create(
                item=item, fingerprint=get_fingerprint(item), status=data['check']['status'],
                findings=Report(findings).findings_as_json(),
            )
        return item

    def create_faq(self, categories):
        for category_order, data in enumerate(categories):
            category = FAQCategory.objects.create(name=data['name'], order=category_order)
            for order, (question, answer) in enumerate(data['items']):
                FAQItem.objects.create(category=category, question=question, answer=answer, order=order)

    def create_booking(self, users, items, data):
        item, renter = items[data['item']], users[data['renter']]
        start_date = timezone.localdate() + timedelta(days=data['start'])
        end_date = start_date + timedelta(days=data['days'])
        completed_at = None
        if data['status'] == BookingRequest.Status.COMPLETED:
            completed_at = timezone.now() + timedelta(days=data['start'] + data['days'])
        booking = BookingRequest.objects.create(
            requester=renter, item=item, status=data['status'], start_date=start_date, end_date=end_date,
            completed_at=completed_at, **get_price_details(item, start_date, end_date),
        )
        if booking.status in BookingRequest.ACTIVE_STATUSES:
            is_request = booking.status == BookingRequest.Status.PENDING
            if is_request:
                notification = notify_booking(booking, 'booking_request', actor=renter)
            else:
                notification = notify_booking(booking, 'booking_approved', actor=item.owner)
            sent_at = timezone.now() - timedelta(days=1 if is_request else 3, minutes=17 * booking.pk)
            Notification.objects.filter(pk=notification.pk).update(created_at=sent_at, is_read=not is_request)
        # The first review is from the renter, the second one is from the owner.
        sides = (renter, item.owner), (item.owner, renter)
        for (reviewer, reviewee), review in zip(sides, data.get('reviews', []), strict=False):
            if review:
                rating, comment = review
                review = Review.objects.create(
                    booking=booking, item=item, reviewer=reviewer, reviewee=reviewee,
                    rating=rating, comment=comment, status=Review.Status.PUBLISHED,
                )
                Review.objects.filter(pk=review.pk).update(created_at=completed_at)

    def create_chat(self, users, items, data):
        item = items[data['item']]
        # Messages refer to the people in the chat by their position here.
        people = users[data['visitor']], item.owner
        chat = Chat.objects.create(item=item)
        chat.participants.set(people)
        sent_at = make_aware(datetime.combine(
            timezone.localdate() - timedelta(days=data['days_ago']), time.fromisoformat(data['time']),
        ))
        for number, (author, text) in enumerate(data['messages'], start=1):
            message = Message.objects.create(
                chat=chat, sender=people[author], recipient=people[1 - author], content=text,
                is_read=number < len(data['messages']),
            )
            sent_at += timedelta(minutes=4)
            Message.objects.filter(pk=message.pk).update(created_at=sent_at)
        Chat.objects.filter(pk=chat.pk).update(last_message_at=sent_at)
        notification = notify_new_message(message, unread_messages=1)
        Notification.objects.filter(pk=notification.pk).update(created_at=sent_at)
