import time
from concurrent.futures import ThreadPoolExecutor
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.db import connection
from django.test import SimpleTestCase, TransactionTestCase

from bookings import services
from bookings.models import BookingRequest
from bookings.pricing import calculate_price
from core.exceptions import DomainError
from items.models import Item, UnavailablePeriod
from notifications.models import Notification

from .base import ApiTestCase
from .factories import day, make_booking, make_item, make_user

Status = BookingRequest.Status


class BookingTestCase(ApiTestCase):
    url = '/api/v1/bookings/'

    def setUp(self):
        super().setUp()
        self.owner, self.renter = make_user('Ben'), make_user('Anna')
        self.item = make_item(self.owner)

    def assertNotified(self, user, notification_type):
        self.assertTrue(
            Notification.objects.filter(recipient=user, notification_type=notification_type).exists(),
            f'{notification_type} was not sent',
        )


class CreateBookingTests(BookingTestCase):
    def book(self, start=5, end=7, item=None):
        return self.client.post(self.url, {
            'item': (item or self.item).pk, 'start_date': day(start), 'end_date': day(end),
        })

    def setUp(self):
        super().setUp()
        self.login(self.renter)

    def test_create(self):
        response = self.book()
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(response.data['owner_id'], self.owner.pk)
        self.assertEqual(response.data['requester_details']['first_name'], 'Anna')
        self.assertNotIn(self.renter.phone_number, str(response.data))
        self.assertNotified(self.owner, 'booking_request')

    def test_invalid_dates(self):
        self.assertIn('end_date', self.book(7, 7).data)
        self.assertEqual(self.book(-1, 3).data['code'], 'past_dates')
        self.assertEqual(self.book(5, 400).data['code'], 'too_far')

    def test_rental_duration(self):
        item = make_item(self.owner, min_rent_duration=3, max_rent_duration=5)
        self.assertEqual(self.book(5, 6, item).data['code'], 'too_short')
        self.assertEqual(self.book(5, 10, item).data['code'], 'too_long')
        self.assertEqual(self.book(5, 9, item).status_code, 201)

    def test_price_does_not_change_with_the_listing(self):
        booking_id = self.book(5, 7).data['id']
        Item.objects.update(price_per_day=9000, deposit=100)
        booking = self.client.get(f'{self.url}{booking_id}/').data
        self.assertEqual((booking['total_price'], booking['deposit']), (1500, None))

    def test_own_item(self):
        self.assertEqual(self.book(item=make_item(self.renter)).data['code'], 'own_item_booking')

    def test_hidden_item(self):
        self.assertEqual(self.book(item=make_item(self.owner, is_published=False)).status_code, 400)

    def test_second_request_for_the_same_item(self):
        self.book()
        self.assertEqual(self.book(20, 25).data['code'], 'duplicate_booking_request')

    def test_dates_blocked_by_the_owner(self):
        UnavailablePeriod.objects.create(item=self.item, start_date=day(7), end_date=day(9))
        self.assertEqual(self.book(5, 7).data['code'], 'item_unavailable')

    def test_dates_booked_by_someone_else(self):
        make_booking(make_user(), self.item, 7, 9, Status.APPROVED)
        self.assertEqual(self.book(5, 7).data['code'], 'booking_conflict')

    def test_pending_requests_do_not_block_dates(self):
        make_booking(make_user(), self.item, 5, 7)
        self.assertEqual(self.book(5, 7).status_code, 201)


class BookingStatusTests(BookingTestCase):
    def setUp(self):
        super().setUp()
        self.booking = make_booking(self.renter, self.item)

    def set_status(self, user, status, **data):
        self.login(user)
        return self.client.patch(f'{self.url}{self.booking.pk}/', {'status': status, **data})

    def test_owner_approves(self):
        self.assertEqual(self.set_status(self.owner, 'approved').data['status'], 'approved')
        self.assertNotified(self.renter, 'booking_approved')

    def test_owner_rejects_with_a_reason(self):
        self.set_status(self.owner, 'rejected', reason='Broken')
        self.assertIn('Broken', Notification.objects.get(recipient=self.renter).message)

    def test_renter_cancels(self):
        self.assertEqual(self.set_status(self.renter, 'cancelled').data['status'], 'cancelled')
        self.assertNotified(self.owner, 'booking_cancelled')

    def test_forbidden_transitions(self):
        self.assertEqual(self.set_status(self.renter, 'approved').status_code, 403)
        self.assertEqual(self.set_status(self.owner, 'cancelled').status_code, 403)
        self.assertEqual(self.set_status(self.owner, 'completed').status_code, 400)
        self.assertEqual(self.set_status(make_user(), 'approved').status_code, 404)

    def test_approved_booking_cannot_be_cancelled_after_it_starts(self):
        BookingRequest.objects.update(status=Status.APPROVED, start_date=day(0))
        self.assertEqual(self.set_status(self.renter, 'cancelled').status_code, 403)

    def test_overlapping_booking_cannot_be_approved(self):
        make_booking(make_user(), self.item, 6, 9, Status.APPROVED)
        self.assertEqual(self.set_status(self.owner, 'approved').data['code'], 'booking_conflict_on_approve')

    def test_calendar_has_changed_before_the_approval(self):
        UnavailablePeriod.objects.create(item=self.item, start_date=day(7), end_date=day(9))
        self.assertEqual(self.set_status(self.owner, 'approved').data['code'], 'item_unavailable_on_approve')
        BookingRequest.objects.update(start_date=day(-1))
        self.assertEqual(self.set_status(self.owner, 'approved').data['code'], 'past_dates')

    def test_confirm_return(self):
        url = f'{self.url}{self.booking.pk}/confirm_return/'
        self.login(self.owner)
        self.assertEqual(self.client.post(url).data['code'], 'invalid_status_for_completion')
        BookingRequest.objects.update(status=Status.APPROVED)
        self.login(self.renter)
        self.assertEqual(self.client.post(url).status_code, 403)
        self.login(self.owner)
        self.assertEqual(self.client.post(url).data['code'], 'rental_not_started')
        BookingRequest.objects.update(start_date=day(0))
        response = self.client.post(url)
        self.assertEqual((response.data['status'], response.data['review_deadline']), ('completed', str(day(14))))
        self.assertNotified(self.renter, 'booking_completed')
        self.assertNotified(self.renter, 'review')
        self.assertNotified(self.owner, 'review')


class BookingListTests(BookingTestCase):
    def test_both_sides_see_the_booking_and_strangers_do_not(self):
        make_booking(self.renter, self.item)
        for user, expected in ((self.owner, 1), (self.renter, 1), (make_user(), 0)):
            self.login(user)
            self.assertEqual(len(self.client.get(self.url).data), expected)

    def test_filter_by_status(self):
        make_booking(self.renter, self.item, status=Status.REJECTED)
        self.login(self.renter)
        self.assertEqual(len(self.client.get(f'{self.url}?status=rejected').data), 1)
        self.assertEqual(len(self.client.get(f'{self.url}?status=pending').data), 0)

    def test_number_of_queries_does_not_depend_on_the_number_of_bookings(self):
        self.login(self.owner)
        make_booking(self.renter, self.item)
        with self.assertNumQueries(6):
            self.client.get(self.url)
        for _ in range(3):
            make_booking(make_user(), make_item(self.owner))
        with self.assertNumQueries(6):
            self.client.get(self.url)

    def test_agreement(self):
        booking = make_booking(self.renter, self.item, status=Status.APPROVED)
        url = f'{self.url}{booking.pk}/download_agreement/'
        self.login(self.renter)
        response = self.client.get(url)
        self.assertEqual(response['Content-Type'], 'application/pdf')
        self.assertTrue(response.content.startswith(b'%PDF-'))
        self.login(make_user())
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_agreement_with_phone_numbers_needs_an_approval(self):
        self.login(self.renter)
        for status in (Status.PENDING, Status.REJECTED, Status.CANCELLED, Status.EXPIRED):
            with self.subTest(status):
                booking = make_booking(self.renter, self.item, status=status)
                response = self.client.get(f'{self.url}{booking.pk}/download_agreement/')
                self.assertEqual((response.status_code, response.data['code']), (403, 'agreement_unavailable'))


class SimultaneousApprovalTests(TransactionTestCase):
    """Threads need committed data, so this is not an ApiTestCase."""

    def test_only_one_of_two_overlapping_requests_is_approved(self):
        owner = make_user('Ben')
        item = make_item(owner)
        requests = [make_booking(make_user(), item, 5, 7), make_booking(make_user(), item, 7, 9)]
        check = services._check_can_be_approved

        def slow_check(booking):
            check(booking)
            time.sleep(0.3)  # long enough for the other approval to pass its own check

        def approve(booking):
            try:
                return services.change_status(booking.pk, owner, Status.APPROVED).status
            except DomainError as error:
                return error.code
            finally:
                connection.close()

        with (
            patch('notifications.services._send_push'),
            patch.object(services, '_check_can_be_approved', slow_check),
            ThreadPoolExecutor(2) as pool,
        ):
            results = list(pool.map(approve, requests))

        self.assertCountEqual(results, ['approved', 'booking_conflict_on_approve'])
        self.assertEqual(BookingRequest.objects.filter(status=Status.APPROVED).count(), 1)


class UpdateBookingsTests(BookingTestCase):
    def test_only_unanswered_past_requests_expire(self):
        missed = make_booking(self.renter, self.item, -1, 3)
        today = make_booking(self.renter, self.item, 0, 3)
        approved = make_booking(self.renter, self.item, -1, 3, Status.APPROVED)
        call_command('update_bookings', stdout=StringIO())
        statuses = dict(BookingRequest.objects.values_list('pk', 'status'))
        self.assertEqual(statuses, {missed.pk: 'expired', today.pk: 'pending', approved.pk: 'approved'})
        self.assertNotified(self.renter, 'booking_expired')
        self.assertNotified(self.owner, 'booking_expired')

    def test_forgotten_rentals_are_completed(self):
        recent = make_booking(self.renter, self.item, -10, -7, Status.APPROVED)
        forgotten = make_booking(self.renter, self.item, -20, -8, Status.APPROVED)
        call_command('update_bookings', stdout=StringIO())
        recent.refresh_from_db()
        forgotten.refresh_from_db()
        self.assertEqual((recent.status, forgotten.status), ('approved', 'completed'))
        self.assertEqual(forgotten.review_deadline, day(14))
        self.assertNotified(self.renter, 'review')


class CalculatePriceTests(SimpleTestCase):
    def test_discounts(self):
        item = Item(price_per_day=100, price_per_week=560, price_per_month=1800)
        cases = {1: (100, 100), 5: (500, 100), 7: (560, 80), 9: (720, 80), 30: (1800, 60), 31: (1860, 60)}
        for days, expected in cases.items():
            with self.subTest(days=days):
                self.assertEqual(calculate_price(item, days), expected)

    def test_longer_rental_never_costs_less(self):
        item = Item(price_per_day=20, price_per_week=100, price_per_month=285)
        self.assertEqual(calculate_price(item, 6), (100, 17))
        totals = [calculate_price(item, days)[0] for days in range(1, 91)]
        self.assertEqual(totals, sorted(totals))

    def test_no_discounts(self):
        self.assertEqual(calculate_price(Item(price_per_day=100), 40), (4000, 100))
