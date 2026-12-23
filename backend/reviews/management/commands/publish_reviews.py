from django.core.management.base import BaseCommand

from reviews.services import publish_overdue_reviews


class Command(BaseCommand):
    help = 'Publish single reviews of deals whose review period is over. Run it daily.'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS(f'Published reviews: {publish_overdue_reviews()}'))
