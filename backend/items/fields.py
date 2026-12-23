import json
import re

from rest_framework import serializers
from rest_framework.utils import html

PERIOD_KEY = re.compile(r'\[(\d+)\]\[(start_date|end_date)\]$')


class DateRangeSerializer(serializers.Serializer):
    start_date = serializers.DateField()
    end_date = serializers.DateField()

    def validate(self, attrs):
        if attrs['start_date'] > attrs['end_date']:
            raise serializers.ValidationError("The end date can't be before the start date.")
        return attrs


class DateRangeListField(serializers.Field):
    """A list of date ranges that also works in multipart forms.

    Listings are created and edited together with photos, that is as multipart/form-data. There the
    ranges come either as a JSON string or as separate `field[0][start_date]` keys.
    """

    def get_value(self, dictionary):
        if html.is_html_input(dictionary) and self.field_name not in dictionary:
            return self._collect_form_keys(dictionary) or serializers.empty
        return dictionary.get(self.field_name, serializers.empty)

    def _collect_form_keys(self, dictionary):
        ranges = {}
        for key, value in dictionary.items():
            match = PERIOD_KEY.fullmatch(key.removeprefix(self.field_name))
            if key.startswith(self.field_name) and match:
                index, name = match.groups()
                ranges.setdefault(int(index), {})[name] = value
        return [ranges[index] for index in sorted(ranges)]

    def to_internal_value(self, data):
        if isinstance(data, str):
            try:
                data = json.loads(data)
            except json.JSONDecodeError as error:
                raise serializers.ValidationError('Invalid JSON.') from error
        serializer = DateRangeSerializer(data=data, many=True)
        serializer.is_valid(raise_exception=True)
        return serializer.validated_data
