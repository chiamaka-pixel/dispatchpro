from datetime import timedelta
from types import SimpleNamespace

import pytest
from django.utils import timezone

from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob
from apps.jobs.services import change_status, create_job

pytestmark = pytest.mark.django_db

JOBS = "/api/v1/jobs/"
SUMMARY = "/api/v1/jobs/summary/"

JOB = dict(
    pickup_address="12 Allen Avenue, Ikeja",
    pickup_contact_name="Ada",
    pickup_phone="08012345678",
    dropoff_address="5 Bode Thomas Street, Surulere",
    dropoff_contact_name="Bola",
    dropoff_phone="08087654321",
    package_description="Box of shoes",
    weight_kg="2.50",
)


@pytest.fixture
def desk(company_a, make_user):
    dispatcher = make_user("bd-dispatcher@example.com", "dispatcher", company_a)
    first_user = make_user("bd-driver1@example.com", "driver", company_a)
    second_user = make_user("bd-driver2@example.com", "driver", company_a)
    return SimpleNamespace(
        dispatcher=dispatcher,
        first_user=first_user,
        first=DriverProfile.objects.create(
            user=first_user, company=company_a, availability="available"
        ),
        second=DriverProfile.objects.create(
            user=second_user, company=company_a, availability="available"
        ),
    )


def new_job(desk, driver=None):
    job = create_job(created_by=desk.dispatcher, **JOB)
    if driver is not None:
        job = change_status(job, "assigned", desk.dispatcher, driver=driver)
    return job


def walk(job, user, *statuses, **extra):
    for status in statuses:
        job = change_status(job, status, user, **extra if status == "failed" else {})
    return job


def ids(response):
    return {row["id"] for row in response.data["results"]}


def test_search_by_part_of_the_tracking_code(api_client, desk):
    wanted = new_job(desk)
    other = new_job(desk)
    api_client.force_authenticate(desk.dispatcher)
    part = wanted.tracking_code[3:7].lower()
    found = ids(api_client.get(JOBS, {"search": part}))
    assert wanted.pk in found
    if part not in other.tracking_code.lower():
        assert other.pk not in found


def test_filter_by_driver(api_client, desk):
    mine = new_job(desk, desk.first)
    theirs = new_job(desk, desk.second)
    api_client.force_authenticate(desk.dispatcher)
    assert ids(api_client.get(JOBS, {"driver": desk.first.pk})) == {mine.pk}
    assert ids(api_client.get(JOBS, {"driver": desk.second.pk})) == {theirs.pk}


def test_filter_by_date(api_client, desk):
    old = new_job(desk)
    DeliveryJob.objects.filter(pk=old.pk).update(
        created_at=timezone.now() - timedelta(days=3)
    )
    fresh = new_job(desk)
    today = timezone.localdate().isoformat()
    api_client.force_authenticate(desk.dispatcher)
    assert ids(api_client.get(JOBS, {"created_from": today})) == {fresh.pk}
    assert ids(api_client.get(JOBS, {"created_to": today})) == {old.pk, fresh.pk}


def test_the_summary_needs_sign_in_and_the_right_role(api_client, desk):
    assert api_client.get(SUMMARY).status_code == 401
    api_client.force_authenticate(desk.first_user)
    assert api_client.get(SUMMARY).status_code == 403


def test_the_summary_counts_only_this_company(api_client, desk, make_user):
    delivered = new_job(desk, desk.first)
    walk(delivered, desk.first_user, "accepted", "picked_up", "in_transit", "delivered")

    failed = new_job(desk, desk.first)
    walk(
        failed,
        desk.first_user,
        "accepted",
        "picked_up",
        "in_transit",
        "failed",
        reason="wrong_address",
    )

    moving = new_job(desk, desk.first)
    walk(moving, desk.first_user, "accepted", "picked_up", "in_transit")

    new_job(desk)  # one more, still pending

    # Another company's job must not be counted.
    other = Company.objects.create(name="Other Co", slug="other-co")
    outsider = make_user("bd-outsider@example.com", "dispatcher", other)
    create_job(created_by=outsider, **JOB)

    api_client.force_authenticate(desk.dispatcher)
    response = api_client.get(SUMMARY)
    assert response.status_code == 200
    assert response.data == {
        "total": 4,
        "in_transit": 1,
        "delivered_today": 1,
        "failed_today": 1,
    }