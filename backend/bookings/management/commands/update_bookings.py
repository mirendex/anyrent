from django.core.management.base import BaseCommand

from bookings.services import complete_forgotten_rentals, expire_unanswered_bookings


class Command(BaseCommand):
    help = 'Close unanswered requests and complete rentals whose return was not confirmed. Run it daily.'

    def handle(self, *args, **options):
        expired, completed = expire_unanswered_bookings(), complete_forgotten_rentals()
        self.stdout.write(self.style.SUCCESS(f'Expired: {expired}, completed: {completed}'))
