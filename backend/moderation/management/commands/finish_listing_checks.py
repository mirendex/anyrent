from django.core.management.base import BaseCommand

from moderation.services import finish_lost_checks


class Command(BaseCommand):
    help = 'Repeat the checks of listings that a restart of the server has interrupted. Run it hourly.'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS(f'Finished: {finish_lost_checks()}'))
