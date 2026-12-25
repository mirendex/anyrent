from django import forms
from django.contrib import admin
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.utils.html import format_html, format_html_join

from core.exceptions import DomainError
from core.media import media_url
from core.text import format_price

from . import services
from .models import ListingCheck

Status = ListingCheck.Status


class StatusFilter(admin.SimpleListFilter):
    """Opens on the queue instead of all the checks."""

    title = "status"
    parameter_name = 'show'

    def lookups(self, request, model_admin):
        others = [choice for choice in Status.choices if choice[0] != Status.IN_REVIEW]
        return [(None, Status.IN_REVIEW.label), *others, ('all', "All")]

    def choices(self, changelist):
        for value, title in self.lookup_choices:
            yield {
                'selected': self.value() == value,
                'query_string': changelist.get_query_string({self.parameter_name: value}),
                'display': title,
            }

    def queryset(self, request, queryset):
        if self.value() is None:
            return queryset.filter(status=Status.IN_REVIEW, is_current=True)
        return queryset if self.value() == 'all' else queryset.filter(status=self.value())


class DecisionForm(forms.ModelForm):
    class Meta:
        model = ListingCheck
        fields = ['note']
        widgets = {'note': forms.Textarea(attrs={'rows': 3})}

    def clean(self):
        if '_publish' not in self.data and not self.cleaned_data.get('note'):
            self.add_error('note', "Tell the owner what to change.")
        return self.cleaned_data


@admin.register(ListingCheck)
class ListingCheckAdmin(admin.ModelAdmin):
    """The queue of listings that a person has to look at."""

    form = DecisionForm
    list_display = ('item', 'reason', 'asked_by_owner', 'status', 'created_at')
    list_filter = (StatusFilter, 'asked_by_owner', 'created_at')
    list_select_related = ('item',)
    list_per_page = 25
    # The oldest are the first in the queue.
    ordering = ('created_at',)
    search_fields = ('item__name', 'item__owner__phone_number')
    actions = None
    readonly_fields = ('listing', 'price', 'photos', 'found', 'status', 'asked_by_owner', 'reviewer', 'reviewed_at')
    fieldsets = (
        (None, {'fields': ('listing', 'price', 'photos')}),
        ("Check", {'fields': ('found', 'status', 'asked_by_owner', 'reviewer', 'reviewed_at')}),
        ("Decision", {'fields': ('note',), 'description': "Needed only if the owner has to change something."}),
    )

    def has_add_permission(self, request):
        return False

    @admin.display(description="Reason")
    def reason(self, check):
        return ', '.join(finding['title'] for finding in check.titled_findings) or self._describe_error(check)

    @staticmethod
    def _describe_error(check):
        if check.error:
            return f"The model has not answered: {check.error}"
        if check.status == Status.IN_REVIEW:
            return "Nothing was found, but a moderator has returned this listing before"
        return "Nothing was found"

    @admin.display(description="Listing")
    def listing(self, check):
        item = check.item
        return format_html(
            '<b><a href="{}">{}</a></b><br>{} &gt; {}<p style="white-space: pre-line; margin-left: 0">{}</p>',
            reverse('admin:items_item_change', args=[item.pk]), item.name,
            item.category.name if item.category else 'No category',
            item.subcategory.name if item.subcategory else 'No subcategory',
            item.description,
        )

    @admin.display(description="Price")
    def price(self, check):
        item = check.item
        prices = [(item.price_per_day, 'day'), (item.price_per_week, 'week'), (item.price_per_month, 'month')]
        return ', '.join(f'{format_price(price)} per {period}' for price, period in prices if price)

    @admin.display(description="Photos")
    def photos(self, check):
        links = [(media_url(image.image), media_url(image.image_thumbnail)) for image in check.item.images.all()]
        return format_html_join(
            ' ', '<a href="{}" target="_blank"><img src="{}" height="160" alt=""></a>', links,
        ) or "No photos"

    @admin.display(description="Found by the check")
    def found(self, check):
        lines = [
            (finding['title'], '' if finding['is_certain'] else ' (not sure)', finding['detail'])
            for finding in check.titled_findings
        ]
        template = '<p style="margin-left: 0"><b>{}</b>{}<br>{}</p>'
        return format_html_join('', template, lines) or self._describe_error(check)

    def render_change_form(self, request, context, *args, obj=None, **kwargs):
        context['can_decide'] = obj and obj.is_current and obj.status in (Status.IN_REVIEW, Status.NEEDS_CHANGES)
        return super().render_change_form(request, context, *args, obj=obj, **kwargs)

    def save_model(self, request, check, form, change):
        """The only thing to save is a decision, see `response_change`."""

    def log_change(self, request, check, message):
        """Written by `response_change`, when the decision is made."""

    def response_change(self, request, check):
        try:
            if '_publish' in request.POST:
                services.approve(check.item, request.user, seen=check.fingerprint)
                decision = "Published"
            else:
                services.return_to_owner(check.item, request.user, check.note, seen=check.fingerprint)
                decision = "Returned to the owner"
        except DomainError as error:
            self.message_user(request, str(error), level='error')
        else:
            super().log_change(request, check, decision)
            self.message_user(request, f"{decision}: {check.item.name}.")
        return HttpResponseRedirect(reverse('admin:moderation_listingcheck_changelist'))
