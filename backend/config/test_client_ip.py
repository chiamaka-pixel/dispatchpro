import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db

URL = "/api/v1/contact/"
GOOD = {
    "name": "Ada Obi",
    "company": "Swift Riders",
    "contact": "0803 000 0000",
    "message": "We want to try DispatchPro for our riders.",
}


@pytest.fixture(autouse=True)
def clean(settings):
    settings.RESEND_API_KEY = ""
    settings.CONTACT_NOTIFY_EMAIL = ""
    cache.clear()
    yield
    cache.clear()


def send(client, forwarded):
    return client.post(URL, GOOD, format="json", HTTP_X_FORWARDED_FOR=forwarded)


def test_fake_addresses_at_the_start_do_not_escape_the_limit():
    client = APIClient()
    for i in range(10):
        assert send(client, f"10.0.0.{i}, 203.0.113.9").status_code == 201
    assert send(client, "10.9.9.9, 203.0.113.9").status_code == 429


def test_different_real_addresses_have_separate_limits():
    client = APIClient()
    for _ in range(10):
        assert send(client, "203.0.113.9").status_code == 201
    assert send(client, "203.0.113.9").status_code == 429
    assert send(client, "203.0.113.10").status_code == 201


def test_garbage_header_is_ignored():
    res = send(APIClient(), "not-an-address")
    assert res.status_code == 201