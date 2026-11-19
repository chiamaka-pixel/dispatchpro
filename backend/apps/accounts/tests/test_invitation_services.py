import hashlib
from datetime import timedelta

import pytest
from django.utils import timezone

from apps.accounts.invitations import (
    InvitationError,
    accept_invitation,
    create_invitation,
    find_valid_invitation,
)
from apps.accounts.models import Invitation, User
from apps.fleet.models import DriverProfile

pytestmark = pytest.mark.django_db

PASSWORD = "Quiet-River-2749-xyz"


@pytest.fixture
def admin(company_a, make_user):
    return make_user("inv-admin@example.com", "admin", company_a)


def invite(company, admin, email="new.person@example.com", role="dispatcher"):
    return create_invitation(
        company=company, email=email, role=role, created_by=admin
    )


def accept(raw, name="New Person", phone=""):
    return accept_invitation(
        raw_token=raw, full_name=name, phone=phone, password=PASSWORD
    )


def test_only_a_hash_of_the_secret_is_stored(company_a, admin):
    invitation, raw = invite(company_a, admin)
    assert invitation.token_hash == hashlib.sha256(raw.encode()).hexdigest()
    assert invitation.token_hash != raw
    assert not Invitation.objects.filter(token_hash=raw).exists()


def test_email_is_saved_in_lowercase(company_a, admin):
    invitation, _ = invite(company_a, admin, email="  Mixed.Case@Example.COM ")
    assert invitation.email == "mixed.case@example.com"


def test_cannot_invite_an_email_that_already_has_an_account(company_a, admin):
    with pytest.raises(InvitationError):
        invite(company_a, admin, email=admin.email.upper())


def test_customer_cannot_be_invited(company_a, admin):
    with pytest.raises(ValueError):
        invite(company_a, admin, role="customer")


def test_new_invitation_replaces_the_older_one(company_a, admin):
    _, first = invite(company_a, admin)
    _, second = invite(company_a, admin)
    assert find_valid_invitation(first) is None
    assert find_valid_invitation(second) is not None


def test_unknown_expired_and_used_links_are_all_refused(company_a, admin):
    assert find_valid_invitation("not-a-real-secret") is None

    invitation, raw = invite(company_a, admin, email="late@example.com")
    Invitation.objects.filter(pk=invitation.pk).update(
        expires_at=timezone.now() - timedelta(minutes=1)
    )
    assert find_valid_invitation(raw) is None
    with pytest.raises(InvitationError):
        accept(raw)

    _, raw2 = invite(company_a, admin, email="used@example.com")
    accept(raw2)
    assert find_valid_invitation(raw2) is None


def test_accepting_creates_a_user_in_the_inviting_company(company_a, admin):
    invitation, raw = invite(company_a, admin, role="dispatcher")
    user = accept(raw, name="Ada Dispatcher", phone="+2348012345678")
    assert user.email == "new.person@example.com"
    assert user.role == "dispatcher"
    assert user.company_id == company_a.pk
    assert user.full_name == "Ada Dispatcher"
    assert user.check_password(PASSWORD)
    invitation.refresh_from_db()
    assert invitation.accepted_at is not None


def test_accepting_a_driver_invitation_creates_a_driver_profile(company_a, admin):
    _, raw = invite(company_a, admin, email="rider@example.com", role="driver")
    user = accept(raw)
    profile = DriverProfile.objects.get(user=user)
    assert profile.company_id == company_a.pk


def test_a_link_works_only_once(company_a, admin):
    _, raw = invite(company_a, admin)
    accept(raw)
    with pytest.raises(InvitationError):
        accept(raw)
    assert User.objects.filter(email="new.person@example.com").count() == 1


def test_a_switched_off_company_cannot_use_its_invitations(company_a, admin):
    _, raw = invite(company_a, admin)
    company_a.is_active = False
    company_a.save()
    assert find_valid_invitation(raw) is None
    with pytest.raises(InvitationError):
        accept(raw)