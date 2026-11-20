"""Forgot password: a link that works once and expires.

Django's own token tool makes the link. The token is tied to the user's
current password, so it stops working the moment the password changes.
"""

import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from .models import User

logger = logging.getLogger(__name__)


def send_reset_email(email: str) -> None:
    """Sends a link if this email belongs to an active user. Says nothing either way."""
    user = User.objects.filter(
        email__iexact=email.strip(), is_active=True, company__is_active=True
    ).first()
    if user is None:
        return
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    link = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"
    if settings.DEBUG:
        # Developer help only. The console email cuts long lines in two
        # (a line ending in "=" continues on the next line), which breaks
        # copying the link. This prints it whole.
        print(f"[DEV ONLY] Reset link: {link}", flush=True)
    try:
        send_mail(
            subject="Reset your DispatchPro password",
            message=(
                f"Hello {user.full_name},\n\n"
                "Use this link to choose a new password. It works once and "
                "expires in 1 hour:\n\n"
                f"{link}\n\n"
                "If you did not ask for this, ignore this email. "
                "Your password has not changed."
            ),
            from_email=None,
            recipient_list=[user.email],
        )
    except Exception:
        # The person must not learn whether the email exists, so never show this.
        logger.exception("Could not send the password reset email")


def find_user_for_reset(uid: str, token: str):
    """The user this link belongs to, or None if the link is wrong, used or expired."""
    try:
        pk = force_str(urlsafe_base64_decode(uid))
        user = User.objects.get(pk=pk, is_active=True, company__is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None
    if not default_token_generator.check_token(user, token):
        return None
    return user