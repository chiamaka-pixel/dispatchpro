import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.inquiries.models import ContactMessage

URL = "/api/v1/contact/"
GOOD = {
    "name": "Ada Obi",
    "company": "Swift Riders",
    "contact": "0803 000 0000",
    "message": "We want to try DispatchPro for our riders.",
}


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.mark.django_db
def test_saves_message_without_login():
    res = APIClient().post(URL, GOOD, format="json")
    assert res.status_code == 201
    assert ContactMessage.objects.count() == 1
    assert ContactMessage.objects.get().company == "Swift Riders"


@pytest.mark.django_db
def test_honeypot_saves_nothing():
    res = APIClient().post(URL, {**GOOD, "website": "http://spam.example"}, format="json")
    assert res.status_code == 201
    assert ContactMessage.objects.count() == 0


@pytest.mark.django_db
def test_short_message_is_rejected():
    res = APIClient().post(URL, {**GOOD, "message": "hi"}, format="json")
    assert res.status_code == 400
    assert ContactMessage.objects.count() == 0


@pytest.mark.django_db
def test_missing_field_is_rejected():
    data = {k: v for k, v in GOOD.items() if k != "contact"}
    res = APIClient().post(URL, data, format="json")
    assert res.status_code == 400


@pytest.mark.django_db
def test_too_many_messages_are_limited():
    client = APIClient()
    for _ in range(10):
        assert client.post(URL, GOOD, format="json").status_code == 201
    assert client.post(URL, GOOD, format="json").status_code == 429
    assert ContactMessage.objects.count() == 10