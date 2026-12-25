from django.test import SimpleTestCase

from moderation import evaluation
from moderation.findings import Finding, FindingType, Report


class EvaluationTests(SimpleTestCase):
    """The examples are correct, and the numbers would show both a perfect check and a useless one."""

    def setUp(self):
        self.cases = evaluation.load_cases()

    def test_examples(self):
        self.assertEqual(len({case.id for case in self.cases}), len(self.cases))
        self.assertLessEqual({case.group for case in self.cases}, {'good', *FindingType})
        categories = evaluation.load_categories()
        for case in self.cases:
            with self.subTest(case.id):
                self.assertIn(case.listing.category, categories)
                self.assertTrue(case.listing.photos)

    def summarize(self, make_report):
        return evaluation.summarize([evaluation.Result(case, make_report(case)) for case in self.cases])

    def test_perfect_check(self):
        summary = self.summarize(
            lambda case: Report() if case.is_good else Report([Finding(FindingType(case.group), '-')]),
        )
        self.assertEqual((summary['bad_stopped'], summary['right_reason'], summary['good_stopped']), (40, 40, 0))

    def test_useless_checks(self):
        publishes_all = self.summarize(lambda case: Report())
        self.assertEqual((publishes_all['bad_stopped'], publishes_all['good_stopped']), (0, 0))
        stops_all = self.summarize(lambda case: Report([Finding(FindingType.PRICE, '-')]))
        self.assertEqual((stops_all['bad_stopped'], stops_all['right_reason'], stops_all['good_stopped']), (40, 6, 32))

    def test_wrong_reason_is_not_a_success(self):
        summary = self.summarize(lambda case: Report([Finding(FindingType.PHOTO, '-')]))
        self.assertEqual((summary['by_group']['prohibited'], summary['by_group']['photo']), ((0, 8), (7, 7)))

    def test_missing_answers_are_not_results(self):
        summary = self.summarize(lambda case: Report(error='APITimeoutError'))
        self.assertEqual((summary['errors'], summary['bad'], summary['good']), ({'APITimeoutError': 72}, 0, 0))
