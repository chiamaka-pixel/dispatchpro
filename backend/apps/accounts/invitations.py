"""Inviting people to a company.

The link a person receives holds a random secret. We keep only its hash, so
nobody who reads the database can use a link. A link works once, expires after
a few days, and can only add the person to the company that invited them.
"""

import hashlib
import secrets
from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.fleet.models import DriverProfile

from .models import Invitation, User

INVITE_DAYS = 3
INVITABLE_ROLES = (User.Role.ADMIN, User.Role.DISPATCHER, User.Role.DRIVER)


class InvitationError(Exception):
    """The invitation cannot be used (unknown, used, expired or replaced)."""


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode()).hexdigest()


def _usable(raw_token: str):
    """Invitations that can still be used for this secret."""
    return Invitation.objects.filter(
        token_hash=hash_token(raw_token),
        accepted_at__isnull=True,
        expires_at__gt=timezone.now(),
        company__is_active=True,
    )


def create_invitation(*, company, email: str, role: str, created_by=None):
    """Returns (invitation, raw_token). The raw token is shown once, never saved."""
    if role not in INVITABLE_ROLES:
        raise ValueError(f"A {role} cannot be invited.")
    if not company.is_active:
        raise InvitationError("company is not active")
    email = email.strip().lower()
    if User.objects.filter(email__iexact=email).exists():
        raise InvitationError("email already has an account")

    raw_token = secrets.token_urlsafe(32)
    with transaction.atomic():
        # A new invitation replaces any older one for the same person.
        Invitation.objects.filter(
            company=company, email__iexact=email, accepted_at__isnull=True
        ).update(expires_at=timezone.now())
        invitation = Invitation.objects.create(
            company=company,
            email=email,
            role=role,
            token_hash=hash_token(raw_token),
            expires_at=timezone.now() + timedelta(days=INVITE_DAYS),
            created_by=created_by,
        )
    return invitation, raw_token


def find_valid_invitation(raw_token: str):
    """The invitation for this secret, or None. Never says WHY it is not valid."""
    return _usable(raw_token).select_related("company").first()


def accept_invitation(*, raw_token: str, full_name: str, phone: str, password: str):
    """Creates the user. Raises InvitationError if the link cannot be used."""
    try:
        with transaction.atomic():
            # Lock the row: two people opening the same link cannot both win.
            invitation = _usable(raw_token).select_for_update().first()
            if invitation is None:
                raise InvitationError("not valid")
            company = invitation.company
            if User.objects.filter(email__iexact=invitation.email).exists():
                raise InvitationError("email already has an account")

            user = User.objects.create_user(
                invitation.email,
                password,
                full_name=full_name,
                phone=phone,
                role=invitation.role,
                company=company,
            )
            if invitation.role == User.Role.DRIVER:
                DriverProfile.objects.create(
                    user=user, company=company, availability="available"
                )
            invitation.accepted_at = timezone.now()
            invitation.save(update_fields=["accepted_at"])
    except IntegrityError as error:
        # Someone created the same email a moment earlier.
        raise InvitationError("email already has an account") from error
    return user