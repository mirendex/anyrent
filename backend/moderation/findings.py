"""What a check can find in a listing and what follows from it.

The model only reports findings. The decision is made here, so it can be read, tested and changed without the model.
"""
from dataclasses import asdict, dataclass, field
from enum import StrEnum


class FindingType(StrEnum):
    PROHIBITED = 'prohibited'
    MANIPULATION = 'manipulation'
    CONTACTS = 'contacts'
    PHOTO = 'photo'
    CATEGORY = 'category'
    PRICE = 'price'


# The owner cannot fix these, and a mistake here is an accusation. Only a person decides.
FOR_A_PERSON = {FindingType.PROHIBITED, FindingType.MANIPULATION}

TITLES = {
    FindingType.PROHIBITED: 'This item may not be allowed',
    FindingType.MANIPULATION: 'The listing tries to influence the check',
    FindingType.CONTACTS: 'Remove the contact details',
    FindingType.PHOTO: 'Check the photos',
    FindingType.CATEGORY: 'Choose another category',
    FindingType.PRICE: 'Check the price',
}


@dataclass(frozen=True)
class Finding:
    type: FindingType
    detail: str
    # False means that the model has doubts, and then a person looks at the listing.
    is_certain: bool = True


@dataclass
class Report:
    """Everything that one check has found."""

    findings: list[Finding] = field(default_factory=list)
    # Why there is no answer from the model. Empty when it has answered.
    error: str = ''
    model: str = ''
    input_tokens: int = 0
    output_tokens: int = 0
    # What the model sees in every photo. It is used only by the evaluation.
    photos: list[str] = field(default_factory=list)

    def findings_as_json(self):
        return [asdict(finding) for finding in self.findings]


class Decision(StrEnum):
    PUBLISH = 'publish'
    NEEDS_CHANGES = 'needs_changes'
    ASK_A_PERSON = 'ask_a_person'


def decide(report):
    if any(finding.type in FOR_A_PERSON for finding in report.findings):
        return Decision.ASK_A_PERSON
    if any(finding.is_certain for finding in report.findings):
        return Decision.NEEDS_CHANGES
    if report.findings or report.error:
        return Decision.ASK_A_PERSON
    return Decision.PUBLISH
