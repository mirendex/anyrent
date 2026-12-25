from rest_framework import serializers

from .models import ListingCheck


class ListingCheckSerializer(serializers.ModelSerializer):
    """What the owner sees. Suspicions are not shown: they are for the person who decides."""

    findings = serializers.SerializerMethodField()
    can_ask_a_person = serializers.SerializerMethodField()

    class Meta:
        model = ListingCheck
        fields = ['status', 'findings', 'note', 'can_ask_a_person']

    def get_findings(self, check):
        # After the decision of a person only the words of that person matter.
        if check.status != ListingCheck.Status.NEEDS_CHANGES or check.reviewed_at:
            return []
        return [
            {key: finding[key] for key in ('type', 'title', 'detail')} for finding in check.titled_findings
        ]

    def get_can_ask_a_person(self, check):
        return check.status == ListingCheck.Status.NEEDS_CHANGES and check.reviewed_at is None
