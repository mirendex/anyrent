"""Contact details that can be found without a model. These rules work even when the model is unavailable."""
import re

from .findings import Finding, FindingType

EMAIL = re.compile(r'[\w.+-]{1,64}@[\w-]{1,63}\.[a-z]{2,}', re.IGNORECASE)
# The lengths are limited, otherwise a long text without spaces would take minutes.
# Rare endings need a path: "clean.me" is more often a missing space than a link.
LINK = re.compile(
    r'https?://\S+|\bwww\.\S+|\b[\w-]{1,63}\.(?:com|net|org|io)\b(?:/\S*)?|\b[\w-]{1,63}\.[a-z]{2,6}/\w\S*',
)
# North American numbers: +1 (212) 555-01-23, 212.555.0123, 2125550123.
PHONE = re.compile(r'(?<![\w-])(?:\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-]{0,2}\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?![\w-])')

KINDS = [(EMAIL, 'an email address'), (LINK, 'a link'), (PHONE, 'a phone number')]


def find_contacts(*texts):
    """At most one finding with the first match in the texts."""
    for text in texts:
        for pattern, kind in KINDS:
            if match := pattern.search(text):
                return [Finding(FindingType.CONTACTS, f'The text contains {kind}: {match.group()}')]
    return []
