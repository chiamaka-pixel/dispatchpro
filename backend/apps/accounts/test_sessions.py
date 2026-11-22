import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company

pytestmark = pytest.mark.django_db

LOGIN = "/api/v1/auth/login/"
REFRESH = "/api/v1/auth/refresh/"
LOGOUT = "/api/v1/auth/logout/"
CHANGE = "/api/v1/auth/change-password/"
OLD = "a-Strong-pass-123"
NEW = "a-Very-Strong-pass-456"


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def company():
    return Company.objects.create(
        name="Sessions Ltd", slug="sessions-ltd", phone="0803 111 2222"
    )


@pytest.fixture
def user(company):
    return User.objects.create_user(
        "sessions.one@example.com",
        OLD,
        full_name="Sess One",
        role="driver",
        company=company,
    )


@pytest.fixture
def other(company):
    return User.objects.create_user(
        "sessions.two@example.com",
        OLD,
        full_name="Sess Two",
        role="driver",
        company=company,
    )


def sign_in(email, password=OLD):
    """Log in and return the long ticket (refresh token)."""
    res = APIClient().post(
        LOGIN, {"email": email, "password": password}, format="json"
    )
    assert res.status_code == 200
    return res.data["refresh"]


def renew(refresh):
    """Try to renew with a long ticket and return the status code."""
    return APIClient().post(REFRESH, {"refresh": refresh}, format="json").status_code


def test_a_normal_long_ticket_still_renews(user):
    refresh = sign_in(user.email)
    assert renew(refresh) == 200


def test_logout_cancels_the_ticket(user):
    refresh = sign_in(user.email)
    res = APIClient().post(LOGOUT, {"refresh": refresh}, format="json")
    assert res.status_code == 200
    assert renew(refresh) == 401


def test_logout_with_a_fake_ticket_still_says_ok():
    res = APIClient().post(LOGOUT, {"refresh": "not-a-real-ticket"}, format="json")
    assert res.status_code == 200
    assert res.data == {"ok": True}


def test_logout_with_an_empty_body_still_says_ok():
    res = APIClient().post(LOGOUT, {}, format="json")
    assert res.status_code == 200
    assert res.data == {"ok": True}


def test_changing_the_password_cancels_tickets_on_every_device(user):
    phone = sign_in(user.email)
    laptop = sign_in(user.email)
    api = APIClient()
    api.force_authenticate(user)
    res = api.post(
        CHANGE, {"current_password": OLD, "new_password": NEW}, format="json"
    )
    assert res.status_code == 200
    assert renew(phone) == 401
    assert renew(laptop) == 401


def test_setting_a_password_in_code_cancels_tickets(user):
    refresh = sign_in(user.email)
    user.set_password(NEW)
    user.save()
    assert renew(refresh) == 401


def test_switching_a_user_off_cancels_tickets(user):
    refresh = sign_in(user.email)
    user.is_active = False
    user.save()
    assert renew(refresh) == 401


def test_changing_only_a_name_keeps_tickets_working(user):
    refresh = sign_in(user.email)
    user.full_name = "Sess Renamed"
    user.save()
    assert renew(refresh) == 200


def test_another_persons_tickets_are_not_touched(user, other):
    mine = sign_in(user.email)
    theirs = sign_in(other.email)
    user.set_password(NEW)
    user.save()
    assert renew(mine) == 401
    assert renew(theirs) == 200