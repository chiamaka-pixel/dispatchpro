import json
import logging
import urllib.error
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"


def notify_new_message(message) -> bool:
    """Email the owner about a new contact message. Never raises.

    Sends nothing if RESEND_API_KEY or CONTACT_NOTIFY_EMAIL is empty.
    Returns True only if Resend accepted the email.
    """
    key = settings.RESEND_API_KEY
    to = settings.CONTACT_NOTIFY_EMAIL
    if not key or not to:
        return False

    name = " ".join(message.name.split())[:80]
    body = {
        "from": settings.RESEND_FROM,
        "to": [to],
        "subject": f"New DispatchPro enquiry from {name}",
        "text": (
            f"Name: {message.name}\n"
            f"Company: {message.company}\n"
            f"Contact: {message.contact}\n\n"
            f"{message.message}\n"
        ),
    }
    request = urllib.request.Request(
        RESEND_URL,
        data=json.dumps(body).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "User-Agent": "dispatchpro/1.0",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return 200 <= response.status < 300
    except (urllib.error.URLError, TimeoutError, OSError):
        # No secrets and no message text in the log.
        logger.warning("Contact notification email could not be sent.")
        return False