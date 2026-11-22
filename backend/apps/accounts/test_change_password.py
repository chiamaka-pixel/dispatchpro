import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company

pytestmark = pytest.mark.django_db

URL = "/api/v1/auth/change-password/"
LOGIN = "/api/v1/auth/login/"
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
        name="Change Pass Ltd", slug="change-pass", phone="0803 777 8888"
    )
    return User.objects.create_user(
        "changer@example.com",
        OLD,
        full_name="Chang Er",
        role="driver",
        company=company,
    )


@pytest.fixture
def client(user):
    api = APIClient()
    api.force_authenticate(user)
    return api


def test_changes_the_password(client, user):
    res = client.post(
        URL, {"current_password": OLD, "new_password": NEW}, format="json"
    )
    assert res.status_code == 200
    user.refresh_from_db()
    assert user.check_password(NEW)
    ok = APIClient().post(LOGIN, {"email": user.email, "password": NEW}, format="json")
    assert ok.status_code == 200
    old = APIClient().post(LOGIN, {"email": user.email, "password": OLD}, format="json")
    assert old.status_code == 401


def test_wrong_current_password_is_refused_without_signing_out(client, user):
    res = client.post(
        URL, {"current_password": "not-my-password", "new_password": NEW}, format="json"
    )
    assert res.status_code == 400
    assert res.data["code"] == "wrong_password"
    user.refresh_from_db()
    assert user.check_password(OLD)


def test_same_password_is_refused(client, user):
    res = client.post(
        URL, {"current_password": OLD, "new_password": OLD}, format="json"
    )
    assert res.status_code == 400
    assert "old password" in res.data["message"]
    user.refresh_from_db()
    assert user.check_password(OLD)


def test_weak_new_password_is_refused(client, user):
    res = client.post(
        URL, {"current_password": OLD, "new_password": "12345678"}, format="json"
    )
    assert res.status_code == 400
    assert res.data["code"] == "weak_password"
    user.refresh_from_db()
    assert user.check_password(OLD)


def test_must_be_signed_in():
    res = APIClient().post(
        URL, {"current_password": OLD, "new_password": NEW}, format="json"
    )
    assert res.status_code == 401


def test_too_many_tries_are_limited(client):
    for _ in range(10):
        res = client.post(
            URL, {"current_password": "wrong-one", "new_password": NEW}, format="json"
        )
        assert res.status_code == 400
    res = client.post(
        URL, {"current_password": "wrong-one", "new_password": NEW}, format="json"
    )
    assert res.status_code == 429