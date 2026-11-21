from decimal import Decimal

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company
from apps.jobs.services import create_job

pytestmark = pytest.mark.django_db

SECRET_BITS = [
    "08012345678",
    "+2348012345678",
    "08087654321",
    "+2348087654321",
    "Allen Avenue",
    "Bode Thomas",
    "Box of shoes",
    "Ada",
    "Bola",
]


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def job():
    company = Company.objects.create(
        name="Swift Riders", slug="swift-riders", phone="0803 111 2222"
    )
    dispatcher = User.objects.create_user(
        "track-dispatcher@example.com",
        "a-Strong-pass-123",
        full_name="Dee Spatcher",
        role="dispatcher",
        company=company,
    )
    return create_job(
        created_by=dispatcher,
        pickup_address="12 Allen Avenue, Ikeja",
        pickup_contact_name="Ada",
        pickup_phone="+2348012345678",
        dropoff_address="5 Bode Thomas Street, Surulere",
        dropoff_contact_name="Bola",
        dropoff_phone="+2348087654321",
        package_description="Box of shoes",
        weight_kg=Decimal("2.50"),
    )


def url(code):
    return f"/api/v1/public/track/{code}/"


def test_known_code_works_without_login(job):
    res = APIClient().get(url(job.tracking_code))
    assert res.status_code == 200
    assert res.data["tracking_code"] == job.tracking_code
    assert res.data["status"] == "pending"
    assert res.data["company_name"] == "Swift Riders"
    assert res.data["support_phone"] == "0803 111 2222"
    assert isinstance(res.data["timeline"], list)


def test_code_is_not_case_sensitive(job):
    res = APIClient().get(url(job.tracking_code.lower()))
    assert res.status_code == 200


def test_answer_has_no_private_details(job):
    res = APIClient().get(url(job.tracking_code))
    text = res.content.decode()
    for bit in SECRET_BITS:
        assert bit not in text


def test_unknown_code_is_404_with_standard_error():
    res = APIClient().get(url("NOPE1234"))
    assert res.status_code == 404
    assert res.data["code"] == "not_found"


def test_too_long_code_is_404():
    res = APIClient().get(url("X" * 60))
    assert res.status_code == 404


def test_many_wrong_guesses_are_limited(job):
    client = APIClient()
    for i in range(60):
        assert client.get(url(f"WRONG{i}")).status_code == 404
    assert client.get(url("WRONG-AGAIN")).status_code == 429