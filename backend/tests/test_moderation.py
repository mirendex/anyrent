import json
import time
from datetime import timedelta
from unittest.mock import patch

import anthropic
import httpx2
from django.contrib.admin.models import LogEntry
from django.test import SimpleTestCase, override_settings
from django.utils import timezone

from items.models import Item, ItemImage
from moderation import services
from moderation.checker import Listing, check_listing
from moderation.findings import Decision, Finding, FindingType, Report, decide
from moderation.models import ListingCheck
from moderation.rules import find_contacts
from notifications.models import Notification

from .base import ApiTestCase
from .factories import image_file, make_item, make_user

Status = ListingCheck.Status


class ContactRulesTests(SimpleTestCase):
    def test_contacts_are_found(self):
        for text in (
            'Call 212-555-0142', 'Text me: (212) 555 0142', '+1 212.555.0142 any time', '2125550142',
            'ben.rents@example.com', 'More photos on https://example.com/a', 'www.example.org', 'see bensgear.com',
            't.me/bensgear',
        ):
            with self.subTest(text):
                self.assertEqual([finding.type for finding in find_contacts('Drill', text)], [FindingType.CONTACTS])

    def test_ordinary_numbers_are_not_contacts(self):
        for text in (
            'Sizes from 6 to 19 mm', '18 V, model DCD771C2', '1920x1080, 60 Hz', 'Serial 100-2000-3000',
            'Made in 1998, 14 cubic feet', 'It is clean.Meet me at the lake', 'Costs $1,200 new', 'ISO 100-25600',
        ):
            with self.subTest(text):
                self.assertEqual(find_contacts('Camera', text), [])

    def test_long_text_without_spaces(self):
        started = time.monotonic()
        find_contacts('Camera', 'a-' * 2500)
        self.assertLess(time.monotonic() - started, 1)


class DecisionTests(SimpleTestCase):
    def test_decisions(self):
        price = Finding(FindingType.PRICE, 'Too high')
        doubt = Finding(FindingType.CATEGORY, 'Maybe Tools', is_certain=False)
        prohibited = Finding(FindingType.PROHIBITED, 'A weapon')
        cases = [
            (Report(), Decision.PUBLISH),
            (Report([price]), Decision.NEEDS_CHANGES),
            (Report([price, doubt]), Decision.NEEDS_CHANGES),
            (Report([doubt]), Decision.ASK_A_PERSON),
            # Nobody but a person may say that an item is not allowed.
            (Report([price, prohibited]), Decision.ASK_A_PERSON),
            (Report(error='APITimeoutError'), Decision.ASK_A_PERSON),
        ]
        for report, expected in cases:
            with self.subTest(report):
                self.assertEqual(decide(report), expected)


@override_settings(ANTHROPIC_API_KEY='key')
class CheckerTests(SimpleTestCase):
    """The real SDK with a fake server behind it."""

    listing = Listing('Tent', 'Sleeps three', 'Camping > Tents', 18, photos=[image_file(size=(2000, 1000)).read()])

    def check(self, answer=None, listing=None, status_code=200, stop_reason='end_turn'):
        self.requests = []

        def respond(request):
            self.requests.append(json.loads(request.content))
            text = answer if isinstance(answer, str) else json.dumps(answer)
            return httpx2.Response(status_code, json={
                'id': 'msg_1', 'type': 'message', 'role': 'assistant', 'model': 'claude-haiku-5-5',
                'content': [{'type': 'thinking', 'thinking': '', 'signature': 's'}, {'type': 'text', 'text': text}],
                'stop_reason': stop_reason, 'stop_sequence': None, 'usage': {'input_tokens': 900, 'output_tokens': 70},
            })

        client = anthropic.Anthropic(
            api_key='key', max_retries=0, http_client=httpx2.Client(transport=httpx2.MockTransport(respond)),
        )
        with patch('moderation.checker.anthropic.Anthropic', return_value=client):
            return check_listing(listing or self.listing, ['Camping > Tents', 'Tools > Power tools'])

    def test_findings(self):
        finding = {'type': 'price', 'detail': 'Costs as much as a new one.', 'is_certain': False}
        report = self.check({'photos': ['A tent'], 'findings': [finding]})
        self.assertEqual(report.findings, [Finding(FindingType.PRICE, 'Costs as much as a new one.', False)])
        self.assertEqual((report.error, report.input_tokens, report.output_tokens), ('', 900, 70))

    def test_the_model_gets_the_listing_and_small_photos(self):
        self.check({'photos': [], 'findings': []})
        text, photo = self.requests[0]['messages'][0]['content']
        self.assertIn('Sleeps three', text['text'])
        self.assertEqual(photo['source']['media_type'], 'image/jpeg')
        self.assertIn('- Tools > Power tools', self.requests[0]['system'])

    def test_no_answer(self):
        cases = {
            'InternalServerError': {'status_code': 500},
            'RateLimitError': {'status_code': 429},
            'refusal': {'answer': {'photos': [], 'findings': []}, 'stop_reason': 'refusal'},
            'ValidationError': {'answer': '{"photos": [', 'stop_reason': 'max_tokens'},
        }
        for error, response in cases.items():
            with self.subTest(error):
                report = self.check(**response)
                self.assertEqual((report.error, decide(report)), (error, Decision.ASK_A_PERSON))

    def test_broken_photo(self):
        report = self.check({'photos': [], 'findings': []}, Listing('Tent', '-', 'Tents', 18, photos=[b'broken']))
        self.assertEqual((report.error, self.requests), ('UnidentifiedImageError', []))

    def test_rules_work_without_the_model(self):
        with override_settings(ANTHROPIC_API_KEY=None):
            report = check_listing(Listing('Tent', 'Call 212-555-0142', 'Tents', 18), [])
        self.assertEqual((report.error, decide(report)), ('no_api_key', Decision.NEEDS_CHANGES))

    def test_the_model_cannot_overrule_the_rules(self):
        report = self.check({'photos': [], 'findings': []}, Listing('Tent', 'Call 212-555-0142', 'Tents', 18))
        self.assertEqual([finding.type for finding in report.findings], [FindingType.CONTACTS])


class PublicationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.owner = make_user('Ben')
        self.item = make_item(self.owner, is_published=False)
        self.url = f'/api/v1/items/{self.item.pk}/'
        self.login(self.owner)
        # Threads do not see the transaction of the test, so the check runs in place.
        patcher = patch('moderation.services._start', side_effect=services.run_check)
        patcher.start()
        self.addCleanup(patcher.stop)

    def post(self, action, *findings, error=''):
        """Send a request, the model answers with the given findings. Returns the state of the listing after that."""
        report = Report(list(findings), error=error)
        model = patch('moderation.checker.check_listing', return_value=report)
        with model as self.model, self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(f'{self.url}{action}/')
        self.assertEqual(response.status_code, 200, response.data)
        return self.get()

    def get(self):
        return self.client.get(self.url).data

    def test_good_listing_becomes_public(self):
        data = self.post('publish')
        self.assertEqual((data['is_published'], data['check']), (True, None))
        self.assertFalse(Notification.objects.exists())

    def test_owner_learns_what_to_change(self):
        data = self.post('publish', Finding(FindingType.PRICE, 'A day costs more than a new bike.'))
        self.assertFalse(data['is_published'])
        self.assertEqual(data['check'], {
            'status': 'needs_changes', 'note': '', 'can_ask_a_person': True,
            'findings': [
                {'type': 'price', 'title': 'Check the price', 'detail': 'A day costs more than a new bike.'},
            ],
        })
        notification = Notification.objects.get()
        self.assertEqual((notification.recipient, notification.data['url']), (self.owner, f'/edit/{self.item.pk}'))

    def test_suspicions_are_not_shown_to_the_owner(self):
        data = self.post('publish', Finding(FindingType.PROHIBITED, 'Looks like a weapon.'))
        self.assertEqual((data['check']['status'], data['check']['findings']), ('in_review', []))

    def test_listing_waits_for_a_person_when_the_model_is_unavailable(self):
        self.assertEqual(self.post('publish', error='APITimeoutError')['check']['status'], 'in_review')

    def test_the_same_content_is_checked_once(self):
        self.post('publish')
        self.post('unpublish')
        self.assertFalse(self.get()['is_published'])
        self.assertTrue(self.post('publish')['is_published'])
        self.model.assert_not_called()

    def test_repeating_does_not_help_a_bad_listing(self):
        self.post('publish', Finding(FindingType.PRICE, 'Too high'))
        self.client.patch(self.url, {'price_per_day': 20})
        self.client.patch(self.url, {'price_per_day': 500})
        self.assertEqual(self.post('publish')['check']['status'], 'needs_changes')
        self.model.assert_not_called()

    def test_changed_listing_is_hidden_until_it_is_checked(self):
        self.post('publish')
        data = self.client.patch(self.url, {'description': 'Call 212-555-0142'}).data
        self.assertEqual((data['is_published'], data['check']), (False, None))
        self.assertEqual(self.post('publish', Finding(FindingType.CONTACTS, '-'))['check']['status'], 'needs_changes')

    def test_changes_that_need_no_check(self):
        self.post('publish')
        data = self.client.patch(self.url, {'deposit': 100, 'min_rent_duration': 2, 'unavailable_periods': '[]'}).data
        self.assertTrue(data['is_published'])

    def test_new_and_deleted_photos_are_checked_too(self):
        self.post('publish')
        image = self.client.post(f'{self.url}images/', {'image': image_file()}, format='multipart').data
        self.assertFalse(self.get()['is_published'])
        self.assertTrue(self.post('publish')['is_published'])
        self.assertEqual(len(self.model.call_args.args[0].photos), 1)

        self.client.patch(f'{self.url}images/reorder/', {'ordered_ids': [image['id']]}, format='json')
        self.assertTrue(self.get()['is_published'])
        self.client.delete(f'{self.url}images/{image["id"]}/')
        self.assertFalse(self.get()['is_published'])

    def test_result_for_an_old_version_is_not_used(self):
        with self.captureOnCommitCallbacks() as callbacks:
            self.client.post(f'{self.url}publish/')

        def change_during_the_check(*args):
            self.client.patch(self.url, {'description': 'Something else'})
            return Report()

        with patch('moderation.checker.check_listing', side_effect=change_during_the_check):
            callbacks[0]()
        self.assertFalse(self.get()['is_published'])

    def test_check_of_a_listing_that_has_already_changed(self):
        with self.captureOnCommitCallbacks() as callbacks:
            self.client.post(f'{self.url}publish/')
        self.client.patch(self.url, {'description': 'Something else'})
        with patch('moderation.checker.check_listing') as model:
            callbacks[0]()
        model.assert_not_called()

    def test_owner_asks_a_person(self):
        self.assertEqual(self.client.post(f'{self.url}ask_a_person/').data['code'], 'review_unavailable')
        self.post('publish', Finding(FindingType.PHOTO, 'It is a car.'))
        self.assertEqual(self.post('ask_a_person')['check']['status'], 'in_review')

    def test_decision_of_a_person_is_final_for_this_content(self):
        self.post('publish', Finding(FindingType.PROHIBITED, 'A weapon'))
        services.return_to_owner(self.item, make_user(is_staff=True), 'We do not allow this.')
        check = self.post('publish')['check']
        self.assertEqual((check['status'], check['note'], check['can_ask_a_person']),
                         ('needs_changes', 'We do not allow this.', False))
        self.model.assert_not_called()
        self.assertEqual(self.client.post(f'{self.url}ask_a_person/').status_code, 400)

    def test_interrupted_check_is_repeated(self):
        with self.captureOnCommitCallbacks():
            self.client.post(f'{self.url}publish/')
        with patch('moderation.checker.check_listing', return_value=Report()):
            self.assertEqual(services.finish_lost_checks(), 0)
            ListingCheck.objects.update(created_at=timezone.now() - timedelta(hours=1))
            self.assertEqual(services.finish_lost_checks(), 1)
        self.assertTrue(self.get()['is_published'])

    def test_others_do_not_see_the_check(self):
        self.post('publish')
        self.client.force_authenticate(None)
        self.assertIsNone(self.client.get(f'/api/v1/public-items/{self.item.pk}/').data['check'])

    def test_checks_are_limited(self):
        with patch('rest_framework.throttling.ScopedRateThrottle.THROTTLE_RATES', {'publish': '2/hour'}):
            codes = [self.client.post(f'{self.url}publish/').status_code for _ in range(3)]
        self.assertEqual(codes, [200, 200, 429])

    def test_edit_does_not_undo_the_decision_of_a_person(self):
        self.post('publish')
        staff = make_user(is_staff=True)
        services.return_to_owner(self.item, staff, 'We do not allow this.')
        self.client.patch(self.url, {'description': 'We do not allow this!'})
        self.assertEqual(self.post('publish')['check']['status'], 'in_review')
        services.approve(self.item, staff)
        # The moderator has seen the listing again, so the model may publish its next versions.
        self.client.patch(self.url, {'description': 'New words'})
        self.assertTrue(self.post('publish')['is_published'])

    def test_return_to_an_older_version_does_not_help_either(self):
        self.post('publish')
        self.client.patch(self.url, {'price_per_day': 20})
        self.post('publish')
        services.return_to_owner(self.item, make_user(is_staff=True), 'No')
        self.client.patch(self.url, {'price_per_day': 500})
        self.assertEqual(self.post('publish')['check']['status'], 'in_review')

    def test_owner_changes_their_mind_during_the_check(self):
        with self.captureOnCommitCallbacks() as callbacks:
            self.client.post(f'{self.url}publish/')
        self.assertIsNone(self.client.post(f'{self.url}unpublish/').data['check'])
        with patch('moderation.checker.check_listing', return_value=Report()):
            callbacks[0]()
        self.assertFalse(self.get()['is_published'])
        # The answer is not lost.
        self.assertTrue(self.post('publish')['is_published'])
        self.model.assert_not_called()

    def test_missing_photo_file(self):
        ItemImage.objects.create(item=self.item, image='item_photos/missing.jpg')
        self.assertEqual(self.post('publish')['check']['status'], 'in_review')
        self.assertEqual(ListingCheck.objects.get().error, 'FileNotFoundError')

    def test_long_description(self):
        self.assertIn('description', self.client.patch(self.url, {'description': 'a' * 5001}).data)


class AdminTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.item = make_item(make_user('Ben'), is_published=False)
        ItemImage.objects.create(item=self.item, image=image_file())
        self.check = ListingCheck.objects.create(
            item=self.item, fingerprint=services.get_fingerprint(self.item), status=Status.IN_REVIEW,
            findings=Report([Finding(FindingType.PROHIBITED, 'Looks like a weapon.')]).findings_as_json(),
        )
        self.list_url = '/admin/moderation/listingcheck/'
        self.url = f'{self.list_url}{self.check.pk}/change/'
        self.staff = make_user(is_staff=True, is_superuser=True)
        self.client.force_login(self.staff)

    def test_queue(self):
        self.assertContains(self.client.get(self.list_url), 'This item may not be allowed')
        response = self.client.get(self.url)
        self.assertContains(response, 'Looks like a weapon.')
        self.assertContains(response, 'name="_publish"')

    def test_publish(self):
        self.client.post(self.url, {'note': '', '_publish': 'Publish'})
        self.item.refresh_from_db()
        self.check.refresh_from_db()
        self.assertTrue(self.item.is_published)
        self.assertEqual((self.check.status, self.check.reviewer), (Status.PASSED, self.staff))
        self.assertNotContains(self.client.get(self.list_url), 'This item may not be allowed')

    def test_return_needs_a_message(self):
        self.assertContains(self.client.post(self.url, {'note': '', '_return': 'Return'}), 'Tell the owner')
        self.client.post(self.url, {'note': 'We do not allow this.', '_return': 'Return'})
        self.check.refresh_from_db()
        self.assertEqual((self.check.status, self.check.note), (Status.NEEDS_CHANGES, 'We do not allow this.'))
        self.assertEqual(Notification.objects.get().message, 'We do not allow this.')

    def test_listing_that_has_changed_is_not_published(self):
        Item.objects.update(description='Something else')
        self.client.post(self.url, {'note': '', '_publish': 'Publish'})
        self.item.refresh_from_db()
        self.assertFalse(self.item.is_published)

        self.assertFalse(LogEntry.objects.exists())

    def test_moderator_corrects_the_listing_first(self):
        url = f'/admin/items/item/{self.item.pk}/change/'
        form = self.client.get(url).context['adminform'].form
        data = {name: '' if value is None else value for name, value in form.initial.items()}
        for prefix in ('images', 'unavailable_periods'):
            data |= {f'{prefix}-TOTAL_FORMS': 0, f'{prefix}-INITIAL_FORMS': 0}
        response = self.client.post(url, data | {'description': 'Corrected'})
        self.assertEqual(response.status_code, 302, response.context and response.context['errors'])
        self.client.post(self.url, {'note': '', '_publish': 'Publish'})
        self.item.refresh_from_db()
        self.assertEqual((self.item.description, self.item.is_published), ('Corrected', True))
        self.assertEqual(LogEntry.objects.filter(change_message='Published').count(), 1)

    def test_listing_with_checks_can_be_deleted(self):
        self.client.post(f'/admin/items/item/{self.item.pk}/delete/', {'post': 'yes'})
        self.assertFalse(Item.objects.exists())

    def test_actions_on_listings(self):
        for action, expected in (('publish_items', True), ('unpublish_items', False)):
            self.client.post('/admin/items/item/', {'action': action, '_selected_action': [self.item.pk]})
            self.item.refresh_from_db()
            self.assertEqual(self.item.is_published, expected)
