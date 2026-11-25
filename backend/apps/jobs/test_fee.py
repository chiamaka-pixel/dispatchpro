from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company

from .models import DeliveryJob
from .serializers import JobCreateSerializer, JobSerializer

pytestmark = pytest.mark.django_db

REPORT_URL = "/api/v1/reports/summary/"
PASSWORD = "a-Strong-pass-123"


@pytest.fixture
def company():
    return Company.objects.create(
        name="Fee Ltd", slug="fee-ltd", phone="0803 000 3333"
    )


def make_user(company, email, role):
    return User.objects.create_user(
        email, PASSWORD, full_name=email.split("@")[0], role=role, company=company
    )


@pytest.fixture
def admin(company):
    return make_user(company, "fee.admin@example.com", "admin")


def make_job(company, creator, status="pending", fee=None):
    return DeliveryJob.objects.create(
        company=company,
        created_by=creator,
        status=status,
        pickup_address="A street",
        pickup_contact_name="Pick",
        pickup_phone="0800000001",
        dropoff_address="B street",
        dropoff_contact_name="Drop",
        dropoff_phone="0800000002",
        package_description="Box",
        weight_kg=Decimal("1.5"),
        delivery_fee=fee,
    )


def create_payload(**extra):
    data = {
        "pickup_address": "1 Allen Avenue, Ikeja",
        "pickup_contact_name": "Ada",
        "pickup_phone": "08031234567",
        "dropoff_address": "5 Admiralty Way, Lekki",
        "dropoff_contact_name": "Bola",
        "dropoff_phone": "08037654321",
        "package_description": "Documents",
        "weight_kg": "2.5",
    }
    data.update(extra)
    return data


def fake_request(user):
    return type("FakeRequest", (), {"user": user})()


def test_a_job_can_have_a_fee_or_none(company, admin):
    with_fee = make_job(company, admin, fee=Decimal("2500.50"))
    without = make_job(company, admin)
    with_fee.refresh_from_db()
    without.refresh_from_db()
    assert with_fee.delivery_fee == Decimal("2500.50")
    assert without.delivery_fee is None


def test_the_database_refuses_a_negative_fee(company, admin):
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            make_job(company, admin, fee=Decimal("-1"))


def test_create_accepts_a_fee_and_works_without_one():
    with_fee = JobCreateSerializer(data=create_payload(delivery_fee="3000"))
    assert with_fee.is_valid(), with_fee.errors
    without = JobCreateSerializer(data=create_payload())
    assert without.is_valid(), without.errors


def test_create_refuses_a_negative_fee():
    bad = JobCreateSerializer(data=create_payload(delivery_fee="-5"))
    assert not bad.is_valid()
    assert "delivery_fee" in bad.errors


def test_office_staff_see_the_fee(company, admin):
    job = make_job(company, admin, fee=Decimal("2500.50"))
    data = JobSerializer(job, context={"request": fake_request(admin)}).data
    assert data["delivery_fee"] == "2500.50"
    dispatcher = make_user(company, "fee.dispatcher@example.com", "dispatcher")
    seen = JobSerializer(job, context={"request": fake_request(dispatcher)}).data
    assert seen["delivery_fee"] == "2500.50"


def test_drivers_never_see_the_fee(company, admin):
    job = make_job(company, admin, fee=Decimal("2500.50"))
    driver = make_user(company, "fee.driver@example.com", "driver")
    data = JobSerializer(job, context={"request": fake_request(driver)}).data
    assert "delivery_fee" not in data


def test_report_adds_fees_of_delivered_jobs_only(company, admin):
    make_job(company, admin, "delivered", fee=Decimal("1000.50"))
    make_job(company, admin, "delivered", fee=Decimal("2000"))
    make_job(company, admin, "delivered")  # no fee: counted, not guessed
    make_job(company, admin, "failed", fee=Decimal("999"))
    api = APIClient()
    api.force_authenticate(admin)
    res = api.get(REPORT_URL)
    assert res.status_code == 200
    assert res.data["delivered_fees"] == "3000.50"
    assert res.data["delivered_without_fee"] == 1


def test_report_with_no_jobs_shows_zero_money(company, admin):
    api = APIClient()
    api.force_authenticate(admin)
    res = api.get(REPORT_URL)
    assert res.data["delivered_fees"] == "0.00"
    assert res.data["delivered_without_fee"] == 0