from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company

from .models import DeliveryJob, FailedDelivery, JobEvent

pytestmark = pytest.mark.django_db

URL = "/api/v1/reports/summary/"
PASSWORD = "a-Strong-pass-123"


@pytest.fixture
def company():
    return Company.objects.create(
        name="Report Ltd", slug="report-ltd", phone="0803 000 1111"
    )


@pytest.fixture
def other_company():
    return Company.objects.create(
        name="Other Report Ltd", slug="other-report", phone="0803 000 2222"
    )


def make_user(company, email, role):
    return User.objects.create_user(
        email, PASSWORD, full_name=email.split("@")[0], role=role, company=company
    )


@pytest.fixture
def admin(company):
    return make_user(company, "report.admin@example.com", "admin")


@pytest.fixture
def admin_client(admin):
    api = APIClient()
    api.force_authenticate(admin)
    return api


def make_job(company, creator, status="pending", distance=None):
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
        distance_km=distance,
    )


def counts_of(data):
    return {row["status"]: row["count"] for row in data["by_status"]}


def test_counts_and_delivery_rate(admin_client, company, admin):
    make_job(company, admin, "delivered")
    make_job(company, admin, "delivered")
    make_job(company, admin, "failed")
    make_job(company, admin, "pending")
    res = admin_client.get(URL)
    assert res.status_code == 200
    assert res.data["total_jobs"] == 4
    counts = counts_of(res.data)
    assert counts["delivered"] == 2
    assert counts["failed"] == 1
    assert counts["pending"] == 1
    assert res.data["delivery_rate"] == 66.7


def test_every_status_is_listed_even_with_zero(admin_client):
    res = admin_client.get(URL)
    assert res.status_code == 200
    assert len(res.data["by_status"]) == len(DeliveryJob.Status.choices)
    assert res.data["total_jobs"] == 0


def test_empty_company_has_no_delivery_rate(admin_client):
    res = admin_client.get(URL)
    assert res.data["delivery_rate"] is None
    assert res.data["delivered_distance_km"] == 0
    assert res.data["by_driver"] == []
    assert res.data["failure_reasons"] == []


def test_other_companies_jobs_are_not_counted(
    admin_client, company, other_company, admin
):
    stranger = make_user(other_company, "stranger.admin@example.com", "admin")
    make_job(company, admin, "delivered")
    make_job(other_company, stranger, "delivered")
    make_job(other_company, stranger, "delivered")
    res = admin_client.get(URL)
    assert res.data["total_jobs"] == 1


def test_dispatchers_and_drivers_are_refused(company):
    for role in ("dispatcher", "driver"):
        person = make_user(company, f"report.{role}@example.com", role)
        api = APIClient()
        api.force_authenticate(person)
        assert api.get(URL).status_code == 403


def test_signed_out_visitors_are_refused():
    assert APIClient().get(URL).status_code == 401


def test_default_range_is_seven_days_and_dates_can_widen_it(
    admin_client, company, admin
):
    recent = make_job(company, admin, "delivered")
    old = make_job(company, admin, "delivered")
    DeliveryJob.objects.filter(pk=old.pk).update(
        created_at=timezone.now() - timedelta(days=10)
    )
    assert admin_client.get(URL).data["total_jobs"] == 1
    start = (timezone.localdate() - timedelta(days=12)).isoformat()
    wide = admin_client.get(URL, {"date_from": start})
    assert wide.status_code == 200
    assert wide.data["total_jobs"] == 2
    assert recent.pk != old.pk


def test_bad_dates_are_refused_with_a_clear_message(admin_client):
    for params in (
        {"date_from": "yesterday"},
        {"date_to": "2026-13-45"},
        {"date_from": "2026-11-25", "date_to": "2026-11-01"},
        {"date_from": "2020-01-01", "date_to": "2026-11-25"},
    ):
        res = admin_client.get(URL, params)
        assert res.status_code == 400
        assert res.data["code"] == "invalid_dates"


def test_failure_reasons_are_counted(admin_client, company, admin):
    job = make_job(company, admin, "failed")
    event = JobEvent.objects.create(
        job=job, from_status="in_transit", to_status="failed", actor=admin
    )
    FailedDelivery.objects.create(
        job=job,
        event=event,
        attempt_number=1,
        reason="customer_unavailable",
        recorded_by=admin,
    )
    res = admin_client.get(URL)
    reasons = {row["reason"]: row["count"] for row in res.data["failure_reasons"]}
    assert reasons == {"customer_unavailable": 1}
    assert res.data["failure_reasons"][0]["label"] == "Customer unavailable"


def test_distance_counts_delivered_jobs_only(admin_client, company, admin):
    make_job(company, admin, "delivered", distance=Decimal("10.5"))
    make_job(company, admin, "delivered", distance=Decimal("4.5"))
    make_job(company, admin, "failed", distance=Decimal("99"))
    res = admin_client.get(URL)
    assert res.data["delivered_distance_km"] == 15.0

def make_driver(company, email):
    from apps.fleet.models import DriverProfile

    user = make_user(company, email, "driver")
    return DriverProfile.objects.create(user=user, company=company)


def test_per_driver_counts(admin_client, company, admin):
    ann = make_driver(company, "report.ann@example.com")
    bob = make_driver(company, "report.bob@example.com")
    for status in ("delivered", "delivered", "failed"):
        job = make_job(company, admin, status)
        job.driver = ann
        job.save()
    job = make_job(company, admin, "delivered")
    job.driver = bob
    job.save()
    make_job(company, admin, "pending")  # no driver: not in the driver list

    res = admin_client.get(URL)
    rows = res.data["by_driver"]
    assert [row["driver_name"] for row in rows] == ["report.ann", "report.bob"]
    assert (rows[0]["total"], rows[0]["delivered"], rows[0]["failed"]) == (3, 2, 1)
    assert (rows[1]["total"], rows[1]["delivered"], rows[1]["failed"]) == (1, 1, 0)
    assert res.data["total_jobs"] == 5