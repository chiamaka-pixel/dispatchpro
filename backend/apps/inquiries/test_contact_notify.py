import json
import urllib.error
from unittest.mock import MagicMock, patch

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.inquiries.models import ContactMessage

URL = "/api/v1/contact/"
OPENER = "apps.inquiries.notify.urllib.request.urlopen"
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


def fake_ok():
    response = MagicMock()
    response.status = 200
    opener = MagicMock()
    opener.return_value.__enter__.return_value = response
    return opener


def configure(settings):
    settings.RESEND_API_KEY = "test-key"
    settings.CONTACT_NOTIFY_EMAIL = "owner@example.com"
    settings.RESEND_FROM = "DispatchPro <onboarding@resend.dev>"


@pytest.mark.django_db
def test_no_key_means_no_email_call():
    with patch(OPENER) as opener:
        res = APIClient().post(URL, GOOD, format="json")
    assert res.status_code == 201
    opener.assert_not_called()


@pytest.mark.django_db
def test_email_is_sent_when_configured(settings):
    configure(settings)
    with patch(OPENER, fake_ok()) as opener:
        res = APIClient().post(URL, GOOD, format="json")
    assert res.status_code == 201
    opener.assert_called_once()
    request = opener.call_args.args[0]
    assert request.get_header("Authorization") == "Bearer test-key"
    body = json.loads(request.data)
    assert body["to"] == ["owner@example.com"]
    assert "Swift Riders" in body["text"]


@pytest.mark.django_db
def test_email_failure_does_not_lose_the_message(settings):
    configure(settings)
    with patch(OPENER, side_effect=urllib.error.URLError("down")):
        res = APIClient().post(URL, GOOD, format="json")
    assert res.status_code == 201
    assert ContactMessage.objects.count() == 1


@pytest.mark.django_db
def test_robot_message_sends_no_email(settings):
    configure(settings)
    with patch(OPENER, fake_ok()) as opener:
        res = APIClient().post(
            URL, {**GOOD, "website": "http://spam.example"}, format="json"
        )
    assert res.status_code == 201
    opener.assert_not_called()