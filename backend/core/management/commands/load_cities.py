import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import City, District

DATA_FILE = Path(__file__).resolve().parents[2] / 'data' / 'cities.json'


class Command(BaseCommand):
    help = 'Add the cities and their districts. Safe to run again.'

    @transaction.atomic
    def handle(self, *args, **options):
        for data in json.loads(DATA_FILE.read_text(encoding='utf-8')):
            city, _ = City.objects.get_or_create(name=data['name'], region=data['region'], country=data['country'])
            District.objects.bulk_create(
                [District(city=city, name=district) for district in data['districts']], ignore_conflicts=True,
            )
        self.stdout.write(self.style.SUCCESS(f'Cities: {City.objects.count()}'))
