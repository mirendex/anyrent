import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from moderation import evaluation


class Command(BaseCommand):
    help = 'Measure the check of listings on the examples from moderation/evals. The requests to the model are paid.'
    # The evaluation needs neither a database nor the libraries of the other apps.
    requires_system_checks = []

    def add_arguments(self, parser):
        parser.add_argument('--model', default=settings.LISTING_CHECK_MODEL)
        parser.add_argument('--repeat', type=int, default=1, help='How many times to check every listing.')
        parser.add_argument('--only', help='Beginning of the ids, for example "price".')
        parser.add_argument('--rules', action='store_true', help='Only the rules, free and without a model.')
        parser.add_argument('--output', type=Path, help='JSON file for all the answers.')

    def handle(self, *args, model, repeat, only, rules, output, **options):
        cases = [case for case in evaluation.load_cases() if case.id.startswith(only or '')]
        if rules:
            results = evaluation.run_rules(cases)
        elif settings.ANTHROPIC_API_KEY:
            results = evaluation.run_model(cases, model, repeat)
        else:
            raise CommandError('ANTHROPIC_API_KEY is not set.')

        self.stdout.write(evaluation.format_summary(evaluation.summarize(results)))
        self.stdout.write('\nMistakes:')
        for result in evaluation.find_mistakes(results):
            reasons = '; '.join(f'{finding.type}: {finding.detail}' for finding in result.report.findings)
            self.stdout.write(f'- {result.case.id}: {result.decision}. {reasons}')
        if output:
            answers = [result.as_json() for result in results]
            output.write_text(json.dumps(answers, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        if all(result.report.error for result in results):
            raise CommandError('The model has not answered a single time.')
