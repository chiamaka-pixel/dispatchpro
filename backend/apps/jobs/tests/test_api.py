from types import SimpleNamespace

import pytest

from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob
from apps.jobs.services import change_status, create_job

pytestmark = pytest.mark.django_db

JOBS = "/api/v1/jobs/"
DRIVER_JOBS = "/api/v1/driver/jobs/"

BODY = dict(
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
def team(company_a, make_user):
    driver_user = make_user("api-driver@example.com", "driver", company_a)
    other_driver_user = make_user("api-driver2@example.com", "driver", company_a)
    return SimpleNamespace(
        dispatcher=make_user("api-dispatcher@example.com", "dispatcher", company_a),
        driver_user=driver_user,
        other_driver_user=other_driver_user,
        driver=DriverProfile.objects.create(
            user=driver_user, company=company_a, availability="available"
        ),
        other_driver=DriverProfile.objects.create(
            user=other_driver_user, company=company_a, availability="available"
        ),
    )


@pytest.fixture
def company_b(make_user):
    company = Company.objects.create(name="Company B", slug="company-b")
    dispatcher = make_user("b-dispatcher@example.com", "dispatcher", company)
    driver_user = make_user("b-driver@example.com", "driver", company)
    return SimpleNamespace(
        company=company,
        dispatcher=dispatcher,
        driver=DriverProfile.objects.create(
            user=driver_user, company=company, availability="available"
        ),
        job=create_job(created_by=dispatcher, **BODY),
    )


def url(job, action=""):
    return f"{JOBS}{job.pk}/{action}"


def assigned_job(team, driver=None):
    job = create_job(created_by=team.dispatcher, **BODY)
    return change_status(
        job, "assigned", team.dispatcher, driver=driver or team.driver
    )


def test_you_must_sign_in(api_client):
    assert api_client.get(JOBS).status_code == 401
    assert api_client.post(JOBS, BODY, format="json").status_code == 401


def test_a_dispatcher_creates_a_job(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        JOBS,
        {**BODY, "company": 999, "status": "delivered", "tracking_code": "HACKED"},
        format="json",
    )
    assert response.status_code == 201
    assert response.data["status"] == "pending"
    assert response.data["tracking_code"].startswith("DP-")
    assert len(response.data["events"]) == 1
    job = DeliveryJob.objects.get(pk=response.data["id"])
    assert job.company_id == team.dispatcher.company_id


def test_a_bad_weight_is_refused(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(JOBS, {**BODY, "weight_kg": "0"}, format="json")
    assert response.status_code == 400


def test_a_driver_cannot_create_or_list_all_jobs(api_client, team):
    api_client.force_authenticate(team.driver_user)
    assert api_client.post(JOBS, BODY, format="json").status_code == 403
    assert api_client.get(JOBS).status_code == 403


def test_a_dispatcher_lists_only_their_own_company(api_client, team, company_b):
    mine = create_job(created_by=team.dispatcher, **BODY)
    api_client.force_authenticate(team.dispatcher)
    response = api_client.get(JOBS)
    assert response.status_code == 200
    ids = [item["id"] for item in response.data["results"]]
    assert ids == [mine.pk]


def test_another_companys_job_is_invisible(api_client, team, company_b):
    api_client.force_authenticate(team.dispatcher)
    job = company_b.job
    assert api_client.get(url(job)).status_code == 404
    assert (
        api_client.post(
            url(job, "assign/"), {"driver_id": team.driver.pk}, format="json"
        ).status_code
        == 404
    )
    assert (
        api_client.post(
            url(job, "transition/"), {"to_status": "cancelled"}, format="json"
        ).status_code
        == 404
    )
    job.refresh_from_db()
    assert job.status == "pending"


def test_a_driver_sees_only_their_own_jobs(api_client, team):
    job = assigned_job(team)
    api_client.force_authenticate(team.other_driver_user)
    assert api_client.get(url(job)).status_code == 404
    assert api_client.get(DRIVER_JOBS).data["results"] == []

    api_client.force_authenticate(team.driver_user)
    assert api_client.get(url(job)).status_code == 200
    results = api_client.get(DRIVER_JOBS).data["results"]
    assert [item["id"] for item in results] == [job.pk]


def test_a_dispatcher_cannot_use_the_driver_list(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    assert api_client.get(DRIVER_JOBS).status_code == 403


def test_assigning_a_driver(api_client, team):
    job = create_job(created_by=team.dispatcher, **BODY)
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        url(job, "assign/"), {"driver_id": team.driver.pk}, format="json"
    )
    assert response.status_code == 200
    assert response.data["status"] == "assigned"
    assert response.data["driver"]["id"] == team.driver.pk
    assert len(response.data["events"]) == 2


def test_assigning_a_driver_of_another_company_is_refused(
    api_client, team, company_b
):
    job = create_job(created_by=team.dispatcher, **BODY)
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        url(job, "assign/"), {"driver_id": company_b.driver.pk}, format="json"
    )
    assert response.status_code == 400
    assert response.data["code"] == "driver_invalid"


def test_assigning_an_off_duty_driver_is_refused(api_client, team):
    DriverProfile.objects.filter(pk=team.driver.pk).update(availability="off_duty")
    job = create_job(created_by=team.dispatcher, **BODY)
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        url(job, "assign/"), {"driver_id": team.driver.pk}, format="json"
    )
    assert response.status_code == 400
    assert response.data["code"] == "driver_unavailable"


def test_a_driver_cannot_assign(api_client, team):
    job = create_job(created_by=team.dispatcher, **BODY)
    api_client.force_authenticate(team.driver_user)
    response = api_client.post(
        url(job, "assign/"), {"driver_id": team.driver.pk}, format="json"
    )
    assert response.status_code == 403


def test_an_illegal_move_gives_409_with_our_error_shape(api_client, team):
    job = assigned_job(team)
    api_client.force_authenticate(team.driver_user)
    response = api_client.post(
        url(job, "transition/"), {"to_status": "delivered"}, format="json"
    )
    assert response.status_code == 409
    assert response.data["code"] == "invalid_transition"
    assert "message" in response.data


def test_the_wrong_person_gets_403(api_client, team):
    job = assigned_job(team)
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        url(job, "transition/"), {"to_status": "accepted"}, format="json"
    )
    assert response.status_code == 403
    assert response.data["code"] == "forbidden"


def test_a_failed_delivery_needs_a_reason(api_client, team):
    job = assigned_job(team)
    for status in ("accepted", "picked_up", "in_transit"):
        job = change_status(job, status, team.driver_user)
    api_client.force_authenticate(team.driver_user)

    missing = api_client.post(
        url(job, "transition/"), {"to_status": "failed"}, format="json"
    )
    assert missing.status_code == 400
    assert missing.data["code"] == "reason_required"

    done = api_client.post(
        url(job, "transition/"),
        {"to_status": "failed", "reason": "wrong_address"},
        format="json",
    )
    assert done.status_code == 200
    assert done.data["status"] == "failed"
    assert done.data["events"][-1]["failure_reason"] == "wrong_address"


def test_a_full_delivery_through_the_api(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    created = api_client.post(JOBS, BODY, format="json")
    job = DeliveryJob.objects.get(pk=created.data["id"])
    api_client.post(url(job, "assign/"), {"driver_id": team.driver.pk}, format="json")

    api_client.force_authenticate(team.driver_user)
    for status in ("accepted", "picked_up", "in_transit", "delivered"):
        response = api_client.post(
            url(job, "transition/"), {"to_status": status}, format="json"
        )
        assert response.status_code == 200, response.data

    assert response.data["status"] == "delivered"
    assert response.data["delivered_at"] is not None
    assert len(response.data["events"]) == 6