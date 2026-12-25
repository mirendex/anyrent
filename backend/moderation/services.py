"""When a listing becomes public.

`Item.is_published` says whether visitors see the listing. It is turned on only here, after a check of exactly this
content. The result of a check is kept, so hiding a listing and publishing it again costs nothing.
"""
import hashlib
import json
import logging
import threading
from datetime import timedelta

from django.db import close_old_connections, transaction
from django.utils import timezone

from core.exceptions import DomainError
from items.models import Category, Item
from notifications.services import notify_listing_needs_changes, notify_listing_published

from . import checker
from .findings import Decision, Report, decide
from .models import ListingCheck

logger = logging.getLogger(__name__)

Status = ListingCheck.Status

STATUS_AFTER = {
    Decision.PUBLISH: Status.PASSED,
    Decision.NEEDS_CHANGES: Status.NEEDS_CHANGES,
    Decision.ASK_A_PERSON: Status.IN_REVIEW,
}
# A check takes seconds. If it is still not finished after this time, the server was restarted in the middle.
LOST_AFTER = timedelta(minutes=10)


def get_fingerprint(item):
    """Hash of everything the check looks at. The order of the photos does not matter."""
    content = [
        item.name, item.description, item.category_id, item.subcategory_id,
        item.price_per_day, item.price_per_week, item.price_per_month,
        sorted(image.pk for image in item.images.all()),
    ]
    return hashlib.sha256(json.dumps(content).encode()).hexdigest()


def _lock(item_id):
    return Item.objects.select_for_update().get(pk=item_id)


# --- Owner ---

@transaction.atomic
def publish(item):
    """The owner wants the listing to be public. Content that has already been checked is not checked again."""
    item = _lock(item.pk)
    if item.is_published:
        return
    fingerprint = get_fingerprint(item)
    check = item.checks.filter(fingerprint=fingerprint).first()
    if check is None:
        _forget_current_check(item)
        check = ListingCheck.objects.create(item=item, fingerprint=fingerprint)
        transaction.on_commit(lambda: _start(check.pk))
    elif not check.is_current:
        _forget_current_check(item)
        check.is_current = True
        check.save(update_fields=['is_current'])
    if check.status == Status.PASSED and _was_returned_by_staff(item):
        check.status = Status.IN_REVIEW
        check.save(update_fields=['status'])
    if check.status == Status.PASSED:
        _set_published(item, True)


@transaction.atomic
def unpublish(item):
    """The owner hides the listing or changes their mind before the end of the check."""
    item = _lock(item.pk)
    if item.is_published:
        _set_published(item, False)
    else:
        _forget_current_check(item)


@transaction.atomic
def content_changed(item):
    """Hide the listing: visitors must not see what nobody has checked."""
    _set_published(item, False)
    _forget_current_check(item)


@transaction.atomic
def ask_a_person(item):
    """The owner thinks that the model is wrong."""
    _lock(item.pk)
    updated = item.checks.filter(
        is_current=True, status=Status.NEEDS_CHANGES, reviewed_at=None,
    ).update(status=Status.IN_REVIEW, asked_by_owner=True)
    if not updated:
        raise DomainError("This listing can't be sent for a review.", 'review_unavailable')


def _was_returned_by_staff(item):
    """After that only a person can publish the listing: a small edit must not undo the decision of a moderator."""
    last = item.checks.exclude(reviewed_at=None).order_by('-reviewed_at').first()
    return last is not None and last.status == Status.NEEDS_CHANGES


def _forget_current_check(item):
    item.checks.filter(is_current=True).update(is_current=False)


def _set_published(item, is_published):
    Item.objects.filter(pk=item.pk).update(is_published=is_published)


# --- Model ---

def _start(check_id):
    """The model needs several seconds, the request of the owner should not wait for it."""
    threading.Thread(target=_run_in_thread, args=(check_id,)).start()


def _run_in_thread(check_id):
    try:
        run_check(check_id)
    finally:
        close_old_connections()


def run_check(check_id):
    check = ListingCheck.objects.select_related('item__category', 'item__subcategory').get(pk=check_id)
    if get_fingerprint(check.item) != check.fingerprint:
        # The listing was changed before the check has started. Its new version gets a check of its own.
        check.delete()
        return
    try:
        report = checker.check_listing(_to_listing(check.item), _get_category_names())
    except Exception as error:
        # For example, the file of a photo is missing. A person will see what is wrong.
        logger.exception('Check %s has failed', check_id)
        report = Report(error=type(error).__name__)
    _finish(check.pk, report)


def finish_lost_checks():
    lost = ListingCheck.objects.filter(
        status=Status.CHECKING, created_at__lt=timezone.now() - LOST_AFTER,
    ).values_list('pk', flat=True)
    for check_id in list(lost):
        run_check(check_id)
    return len(lost)


def _to_listing(item):
    return checker.Listing(
        name=item.name,
        description=item.description,
        category=_get_category_name(item.category, item.subcategory),
        price_per_day=item.price_per_day,
        price_per_week=item.price_per_week,
        price_per_month=item.price_per_month,
        photos=[_read(image.image) for image in item.images.all()],
    )


def _read(file):
    with file.open('rb') as opened:
        return opened.read()


def _get_category_name(category, subcategory):
    return ' > '.join(part.name for part in (category, subcategory) if part) or 'not set'


def _get_category_names():
    return [
        _get_category_name(category, subcategory)
        for category in Category.objects.prefetch_related('subcategories')
        for subcategory in category.subcategories.all() or [None]
    ]


@transaction.atomic
def _finish(check_id, report):
    check = ListingCheck.objects.select_related('item').get(pk=check_id)
    item = _lock(check.item_id)
    # A person may have decided while the model was thinking.
    check.refresh_from_db(fields=['status', 'is_current'])
    if check.status != Status.CHECKING:
        return
    check.status = STATUS_AFTER[decide(report)]
    if check.status == Status.PASSED and _was_returned_by_staff(item):
        check.status = Status.IN_REVIEW
    check.findings = report.findings_as_json()
    check.error = report.error
    check.model = report.model
    check.input_tokens = report.input_tokens
    check.output_tokens = report.output_tokens
    check.save()
    if not check.is_current:
        return
    if check.status == Status.PASSED:
        _set_published(item, True)
    elif check.status == Status.NEEDS_CHANGES:
        notify_listing_needs_changes(item, check.titled_findings[0]['detail'])


# --- Staff ---

@transaction.atomic
def approve(item, reviewer, seen=None):
    """A person publishes the listing, whatever the model has said. `seen` is the fingerprint of what they looked at."""
    item = _lock(item.pk)
    _require_the_same(item, seen)
    if item.is_published:
        return
    _save_decision(item, reviewer, Status.PASSED, note='')
    _set_published(item, True)
    notify_listing_published(item)


@transaction.atomic
def return_to_owner(item, reviewer, note, seen=None):
    """The same content cannot be published after this, the owner has to change it."""
    item = _lock(item.pk)
    _require_the_same(item, seen)
    _save_decision(item, reviewer, Status.NEEDS_CHANGES, note)
    _set_published(item, False)
    notify_listing_needs_changes(item, note)


def content_changed_by_staff(item):
    """A moderator may correct a listing before the decision, the check goes on with the new content."""
    item.checks.filter(is_current=True).update(fingerprint=get_fingerprint(item))


def _require_the_same(item, seen):
    if seen is not None and seen != get_fingerprint(item):
        raise DomainError('The owner has changed this listing in the meantime.', 'listing_changed')


def _save_decision(item, reviewer, status, note):
    _forget_current_check(item)
    fingerprint = get_fingerprint(item)
    check = item.checks.filter(fingerprint=fingerprint).first() or ListingCheck(item=item, fingerprint=fingerprint)
    check.is_current = True
    check.status = status
    check.note = note
    check.reviewer = reviewer
    check.reviewed_at = timezone.now()
    check.save()
