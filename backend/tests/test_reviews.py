from datetime import timedelta
from io import StringIO

from django.core.management import call_command
from django.utils import timezone

from bookings.models import REVIEW_WINDOW, BookingRequest
from notifications.models import Notification
from reviews.models import Review

from .base import ApiTestCase
from .factories import make_booking, make_item, make_user


class ReviewTests(ApiTestCase):
    url = '/api/v1/reviews/'

    def setUp(self):
        super().setUp()
        self.owner, self.renter = make_user('Ben'), make_user('Anna')
        self.booking = make_booking(
            self.renter, make_item(self.owner), -5, -2, BookingRequest.Status.COMPLETED,
        )

    def review(self, user, rating=5, comment='All good'):
        self.login(user)
        return self.client.post(self.url, {'booking': self.booking.pk, 'rating': rating, 'comment': comment})

    def finish_review_period(self):
        BookingRequest.objects.update(completed_at=timezone.now() - REVIEW_WINDOW - timedelta(days=1))

    def test_reviews_are_hidden_until_both_sides_leave_them(self):
        self.assertEqual(self.review(self.renter).data['status'], 'pending')
        self.assertEqual(self.client.get(self.url).data, [])
        self.assertEqual(self.review(self.owner, rating=4).data['status'], 'published')

        response = self.client.get(f'{self.url}?reviewee_id={self.owner.pk}')
        self.assertEqual([review['rating'] for review in response.data], [5])
        self.assertEqual(response.data[0]['reviewer_details']['first_name'], 'Anna')
        profile = self.client.get(f'/api/v1/public-profiles/{self.owner.pk}/').data
        self.assertEqual((profile['average_rating'], profile['reviews_count']), (5, 1))
        self.assertEqual(profile['total_transactions'], 1)
        for user in (self.owner, self.renter):
            notifications = Notification.objects.filter(recipient=user, title='Your review has been published')
            self.assertTrue(notifications.exists())

    def test_hidden_review_is_not_shown_in_the_booking(self):
        self.review(self.renter)
        self.login(self.owner)
        url = f'/api/v1/bookings/{self.booking.pk}/'
        self.assertIsNone(self.client.get(url).data['other_review_details'])
        self.review(self.owner)
        self.assertEqual(self.client.get(url).data['other_review_details']['rating'], 5)

    def test_single_review_is_published_when_the_period_ends(self):
        self.review(self.renter)
        call_command('publish_reviews', stdout=StringIO())
        self.assertEqual(Review.objects.get().status, 'pending')

        self.finish_review_period()
        call_command('publish_reviews', stdout=StringIO())
        self.assertEqual(Review.objects.get().status, 'published')

    def test_review_hidden_by_an_admin_stays_hidden(self):
        self.review(self.renter)
        Review.objects.update(status=Review.Status.HIDDEN)
        self.finish_review_period()
        call_command('publish_reviews', stdout=StringIO())
        self.assertEqual(Review.objects.get().status, 'hidden')

    def test_restrictions(self):
        self.assertEqual(self.review(make_user()).status_code, 403)
        self.assertEqual(self.review(self.renter, rating=6).status_code, 400)
        self.review(self.renter)
        self.assertEqual(self.review(self.renter).data['code'], 'review_already_exists')

        BookingRequest.objects.update(status=BookingRequest.Status.APPROVED)
        self.assertEqual(self.review(self.owner).data['code'], 'booking_not_completed')
        BookingRequest.objects.update(status=BookingRequest.Status.COMPLETED)
        self.finish_review_period()
        self.assertEqual(self.review(self.owner).data['code'], 'review_period_expired')
