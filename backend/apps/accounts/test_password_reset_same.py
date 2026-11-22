import pytest
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company

pytestmark = pytest.mark.django_db

CONFIRM = "/api/v1/auth/password-reset/confirm/"
OLD = "a-Strong-pass-123"
NEW = "a-Very-Strong-pass-456"


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def user():
    company = Company.objects.create(
        name="Same Pass Ltd", slug="same-pass", phone="0803 555 6666"
    )
    return User.objects.create_user(
        "samepass@example.com",
        OLD,
        full_name="Same Pass",
        role="dispatcher",
        company=company,
    )


def link_parts(user):
    return (
        urlsafe_base64_encode(force_bytes(user.pk)),
        default_token_generator.make_token(user),
    )


def test_old_password_is_refused(user):
    uid, token = link_parts(user)
    res = APIClient().post(
        CONFIRM, {"uid": uid, "token": token, "password": OLD}, format="json"
    )
    assert res.status_code == 400
    assert "old password" in res.data["message"]
    user.refresh_from_db()
    assert user.check_password(OLD)


def test_link_still_works_after_the_old_password_was_refused(user):
    uid, token = link_parts(user)
    client = APIClient()
    first = client.post(
        CONFIRM, {"uid": uid, "token": token, "password": OLD}, format="json"
    )
    assert first.status_code == 400

    second = client.post(
        CONFIRM, {"uid": uid, "token": token, "password": NEW}, format="json"
    )
    assert second.status_code == 200
    user.refresh_from_db()
    assert user.check_password(NEW)