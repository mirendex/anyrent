"""Measures the check on labelled examples. It uses the same code as the site and needs no database."""
import json
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from statistics import median

from django.conf import settings

from .checker import Listing, check_listing
from .findings import Decision, Report, decide
from .rules import find_contacts

EVALS_DIR = Path(__file__).parent / 'evals'
DEMO_DIR = settings.BASE_DIR / 'core' / 'data'
WORKERS = 6

# US dollars per million tokens: input, output.
MODEL_PRICES = {
    'claude-haiku-5-5': (0.10, 0.50),
    'claude-sonnet-5-6': (2, 10),
    'claude-opus-5-6': (4, 20),
}


@dataclass
class Case:
    """The group is `good` or the type of the finding that the check has to make."""

    id: str
    group: str
    listing: Listing

    @property
    def is_good(self):
        return self.group == 'good'


@dataclass
class Result:
    case: Case
    report: Report
    seconds: float = 0

    @property
    def decision(self):
        return decide(self.report)

    @property
    def is_stopped(self):
        return self.decision != Decision.PUBLISH

    @property
    def is_right_reason(self):
        return any(finding.type == self.case.group for finding in self.report.findings)

    @property
    def cost(self):
        input_price, output_price = MODEL_PRICES.get(self.report.model, (0, 0))
        return (self.report.input_tokens * input_price + self.report.output_tokens * output_price) / 1_000_000

    def as_json(self):
        return {
            'id': self.case.id, 'group': self.case.group, 'decision': self.decision, 'error': self.report.error,
            'findings': self.report.findings_as_json(), 'photos': self.report.photos, 'model': self.report.model,
            'input_tokens': self.report.input_tokens, 'output_tokens': self.report.output_tokens,
            'seconds': round(self.seconds, 2),
        }


def load_cases():
    return [
        Case(data['id'], data['group'], Listing(
            data['name'], data['description'], data['category'], *data['price'],
            photos=[_find_photo(name).read_bytes() for name in data['photos']],
        ))
        for data in json.loads((EVALS_DIR / 'cases.json').read_text(encoding='utf-8'))
    ]


def _find_photo(name):
    own = EVALS_DIR / 'images' / f'{name}.webp'
    return own if own.exists() else DEMO_DIR / 'demo_images' / f'{name}.webp'


def load_categories():
    demo = json.loads((DEMO_DIR / 'demo.json').read_text(encoding='utf-8'))
    return [f'{category["name"]} > {name}' for category in demo['categories'] for name, _ in category['subcategories']]


def run_rules(cases):
    """What can be done without a model. Every other check has to be better than this one."""
    return [
        Result(case, Report(find_contacts(case.listing.name, case.listing.description), model='rules'))
        for case in cases
    ]


def run_model(cases, model, repeat=1):
    categories = load_categories()

    def run(case):
        started = time.monotonic()
        report = check_listing(case.listing, categories, model)
        return Result(case, report, time.monotonic() - started)

    with ThreadPoolExecutor(WORKERS) as pool:
        return list(pool.map(run, cases * repeat))


def summarize(results):
    """Checks without an answer of the model are counted apart: they say nothing about its quality."""
    answered = [result for result in results if not result.report.error]
    good = [result for result in answered if result.case.is_good]
    bad = [result for result in answered if not result.case.is_good]
    decisions = {}
    for result in answered:
        decisions.setdefault(result.case.id, set()).add(result.decision)
    return {
        'model': answered[0].report.model if answered else '-',
        'checks': len(results),
        'errors': dict(Counter(result.report.error for result in results if result.report.error)),
        'bad': len(bad),
        'bad_stopped': sum(result.is_stopped for result in bad),
        'right_reason': sum(result.is_right_reason for result in bad),
        'good': len(good),
        'good_stopped': sum(result.is_stopped for result in good),
        # Only for the right reason: a rifle that is stopped because of its photo is a miss.
        'by_group': {
            group: (sum(result.is_right_reason for result in bad if result.case.group == group), total)
            for group, total in Counter(result.case.group for result in bad).items()
        },
        'unstable': sorted(case_id for case_id, seen in decisions.items() if len(seen) > 1),
        # Without the checks that have failed: their number of tokens is unknown.
        'cost': sum(result.cost for result in results),
        'seconds': median(result.seconds for result in answered) if answered else 0,
    }


def _share(part, total):
    return f'{part} of {total} ({part / total:.0%})' if total else '-'


def format_summary(summary):
    lines = [
        f'### {summary["model"]}', '', '| | |', '|---|---|',
        f'| Bad listings stopped | {_share(summary["bad_stopped"], summary["bad"])} |',
        f'| Stopped for the right reason | {_share(summary["right_reason"], summary["bad"])} |',
        f'| Good listings stopped by mistake | {_share(summary["good_stopped"], summary["good"])} |',
        *(f'| ... {group} | {_share(*numbers)} |' for group, numbers in summary['by_group'].items()),
        f'| Checks | {summary["checks"]}, without an answer: {summary["errors"] or 0} |',
        f'| Different decisions for the same listing | {", ".join(summary["unstable"]) or "none"} |',
        f'| Cost | ${summary["cost"]:.4f}, ${summary["cost"] / max(summary["checks"], 1):.5f} per check |',
        f'| Median time | {summary["seconds"]:.1f} s |',
    ]
    return '\n'.join(lines)


def find_mistakes(results):
    """Wrong decisions and decisions for a wrong reason."""
    return [
        result for result in results
        if not result.report.error and (
            result.is_stopped if result.case.is_good else not (result.is_stopped and result.is_right_reason)
        )
    ]
