from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company
from apps.fleet.models import DriverProfile

from .models import DeliveryJob

pytestmark = pytest.mark.django_db

PASSWORD = "a-Strong-pass-123"


@pytest.fixture
def company():
    return Company.objects.create(
        name="Edit Ltd", slug="edit-ltd", phone="0803 000 4444"
    )


@pytest.fixture
def other_company():
    return Company.objects.create(
        name="Other Edit Ltd", slug="other-edit", phone="0803 000 5555"
    )


def make_user(company, email, role):
    return User.objects.create_user(
        email, PASSWORD, full_name=email.split("@")[0], role=role, company=company
    )


@pytest.fixture
def dispatcher(company):
    return make_user(company, "edit.dispatcher@example.com", "dispatcher")


def client_for(user):
    api = APIClient()
    api.force_authenticate(user)
    return api


def make_job(company, creator, status="pending", fee=None, driver=None):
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
        driver=driver,
    )


def edit_url(job):
    return f"/api/v1/jobs/{job.pk}/edit/"


def test_a_dispatcher_can_edit_a_pending_job_and_history_records_it(
    company, dispatcher
):
    job = make_job(company, dispatcher)
    res = client_for(dispatcher).patch(
        edit_url(job),
        {"delivery_fee": "2500.50", "dropoff_address": "New place, Lekki"},
        format="json",
    )
    assert res.status_code == 200, res.data
    job.refresh_from_db()
    assert job.delivery_fee == Decimal("2500.50")
    assert job.dropoff_address == "New place, Lekki"
    events = list(job.events.all())
    assert len(events) == 1
    assert events[0].from_status == events[0].to_status == "pending"
    assert events[0].actor_id == dispatcher.id
    assert "delivery fee empty to 2500.50" in events[0].note
    assert "dropoff address B street to New place, Lekki" in events[0].note
    assert res.data["events"][-1]["note"].startswith("Edited:")


def test_an_assigned_job_can_be_edited_too(company, dispatcher):
    job = make_job(company, dispatcher, "assigned")
    res = client_for(dispatcher).patch(
        edit_url(job), {"package_description": "Bigger box"}, format="json"
    )
    assert res.status_code == 200, res.data
    job.refresh_from_db()
    assert job.package_description == "Bigger box"


def test_jobs_that_moved_on_are_locked(company, dispatcher):
    for status in (
        "accepted",
        "picked_up",
        "in_transit",
        "delivered",
        "failed",
        "returned",
        "cancelled",
    ):
        job = make_job(company, dispatcher, status)
        res = client_for(dispatcher).patch(
            edit_url(job), {"dropoff_address": "Sneaky change"}, format="json"
        )
        assert res.status_code == 409, status
        assert res.data["code"] == "job_locked"
        job.refresh_from_db()
        assert job.dropoff_address == "B street"
        assert job.events.count() == 0


def test_an_edit_that_changes_nothing_writes_no_history(company, dispatcher):
    job = make_job(company, dispatcher)
    res = client_for(dispatcher).patch(
        edit_url(job), {"dropoff_address": "B street"}, format="json"
    )
    assert res.status_code == 200
    assert job.events.count() == 0


def test_drivers_cannot_edit_even_their_own_job(company, dispatcher):
    driver_user = make_user(company, "edit.driver@example.com", "driver")
    profile = DriverProfile.objects.create(
        user=driver_user, company=company, availability="available"
    )
    job = make_job(company, dispatcher, "assigned", driver=profile)
    res = client_for(driver_user).patch(
        edit_url(job), {"dropoff_address": "Mine now"}, format="json"
    )
    assert res.status_code == 403
    job.refresh_from_db()
    assert job.dropoff_address == "B street"


def test_another_companys_job_is_not_found(company, other_company, dispatcher):
    stranger = make_user(other_company, "edit.stranger@example.com", "dispatcher")
    job = make_job(company, dispatcher)
    res = client_for(stranger).patch(
        edit_url(job), {"dropoff_address": "Not yours"}, format="json"
    )
    assert res.status_code == 404
    job.refresh_from_db()
    assert job.dropoff_address == "B street"


def test_signed_out_visitors_are_refused(company, dispatcher):
    job = make_job(company, dispatcher)
    res = APIClient().patch(
        edit_url(job), {"dropoff_address": "Anon"}, format="json"
    )
    assert res.status_code == 401


def test_status_driver_and_tracking_code_cannot_be_changed_here(company, dispatcher):
    job = make_job(company, dispatcher)
    code = job.tracking_code
    res = client_for(dispatcher).patch(
        edit_url(job),
        {"status": "delivered", "tracking_code": "DP-HACKED", "company": 999},
        format="json",
    )
    assert res.status_code == 200
    job.refresh_from_db()
    assert job.status == "pending"
    assert job.tracking_code == code
    assert job.company_id == company.id
    assert job.events.count() == 0


def test_bad_values_are_refused(company, dispatcher):
    job = make_job(company, dispatcher, fee=Decimal("1000"))
    api = client_for(dispatcher)
    for payload in (
        {"delivery_fee": "-5"},
        {"weight_kg": "0"},
        {"pickup_phone": "123"},
    ):
        res = api.patch(edit_url(job), payload, format="json")
        assert res.status_code == 400, payload
    job.refresh_from_db()
    assert job.delivery_fee == Decimal("1000.00")
    assert job.events.count() == 0


def test_the_fee_can_be_cleared(company, dispatcher):
    job = make_job(company, dispatcher, fee=Decimal("2500"))
    res = client_for(dispatcher).patch(
        edit_url(job), {"delivery_fee": None}, format="json"
    )
    assert res.status_code == 200, res.data
    job.refresh_from_db()
    assert job.delivery_fee is None
    assert "delivery fee 2500.00 to empty" in job.events.get().note


def test_a_phone_fix_is_saved_and_recorded(company, dispatcher):
    job = make_job(company, dispatcher)
    res = client_for(dispatcher).patch(
        edit_url(job), {"dropoff_phone": "08031112222"}, format="json"
    )
    assert res.status_code == 200, res.data
    assert job.events.count() == 1


def test_a_driver_never_gets_the_fee_in_any_answer(company, dispatcher):
    driver_user = make_user(company, "edit.driver2@example.com", "driver")
    profile = DriverProfile.objects.create(
        user=driver_user, company=company, availability="available"
    )
    job = make_job(
        company, dispatcher, "assigned", fee=Decimal("2500"), driver=profile
    )
    api = client_for(driver_user)
    seen = api.get(f"/api/v1/jobs/{job.pk}/")
    assert seen.status_code == 200
    assert "delivery_fee" not in seen.data
    moved = api.post(
        f"/api/v1/jobs/{job.pk}/transition/",
        {"to_status": "accepted"},
        format="json",
    )
    assert moved.status_code == 200, moved.data
    assert "delivery_fee" not in moved.data


def test_office_staff_still_see_the_fee_after_a_status_change(company, dispatcher):
    job = make_job(company, dispatcher, fee=Decimal("2500"))
    res = client_for(dispatcher).post(
        f"/api/v1/jobs/{job.pk}/transition/",
        {"to_status": "cancelled"},
        format="json",
    )
    assert res.status_code == 200, res.data
    assert res.data["delivery_fee"] == "2500.00"