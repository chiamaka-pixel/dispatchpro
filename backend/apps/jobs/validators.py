import re

from django.core.exceptions import ValidationError

MESSAGE = "Enter a Nigerian phone number like 0801 234 5678"

# [0-9], not \d: \d would also accept digits from other scripts.
LOCAL = re.compile(r"0([789][01][0-9]{8})")
INTERNATIONAL = re.compile(r"234([789][01][0-9]{8})")


def normalize_ng_phone(value: str) -> str:
    """Return +234XXXXXXXXXX, or raise ValidationError.

    Same rules as frontend/lib/phone.ts. Keep the two in step.
    """
    cleaned = re.sub(r"[\s-]", "", value).removeprefix("+")
    match = LOCAL.fullmatch(cleaned) or INTERNATIONAL.fullmatch(cleaned)
    if not match:
        raise ValidationError(MESSAGE)
    return f"+234{match.group(1)}"