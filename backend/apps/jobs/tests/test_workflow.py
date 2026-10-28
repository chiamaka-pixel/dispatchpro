from types import SimpleNamespace

import pytest

from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob, FailedDelivery
from apps.jobs.services import change_status, create_job
from apps.jobs.workflow import TRANSITIONS, WorkflowError

pytestmark = pytest.mark.django_db

STATUSES = DeliveryJob.Status.values

JOB_FIELDS = dict(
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
def people(company_a, make_user):
    driver_user = make_user("wf-driver@example.com", "driver", company_a)
    other_driver_user = make_user("wf-driver2@example.com", "driver", company_a)
    return SimpleNamespace(
        admin=make_user("wf-admin@example.com", "admin", company_a),
        dispatcher=make_user("wf-dispatcher@example.com", "dispatcher", company_a),
        driver_user=driver_user,
        other_driver_user=other_driver_user,
        driver=DriverProfile.objects.create(
            user=driver_user, company=company_a, availability="available"
        ),
        other_driver=DriverProfile.objects.create(
            user=other_driver_user, company=company_a, availability="available"
        ),
    )


def job_in_status(people, status):
    """Makes a job and puts it in any status. For test setup only."""
    job = create_job(created_by=people.dispatcher, **JOB_FIELDS)
    driver = None if status == "pending" else people.driver
    DeliveryJob.objects.filter(pk=job.pk).update(status=status, driver=driver)
    return DeliveryJob.objects.get(pk=job.pk)


def test_every_rule_uses_real_statuses():
    for from_status, to_status in TRANSITIONS:
        assert from_status in STATUSES
        assert to_status in STATUSES


ALLOWED = [
    (from_status, to_status, who)
    for (from_status, to_status), whos in TRANSITIONS.items()
    for who in sorted(whos)
]


@pytest.mark.parametrize("from_status,to_status,who", ALLOWED)
def test_every_allowed_move_works(people, from_status, to_status, who):
    job = job_in_status(people, from_status)
    actor = people.dispatcher if who == "dispatch" else people.driver_user
    extra = {}
    if to_status == "assigned":
        extra["driver"] = people.driver
    if to_status == "failed":
        extra["reason"] = "wrong_address"

    updated = change_status(job, to_status, actor, **extra)

    assert updated.status == to_status
    assert (
        updated.events.filter(from_status=from_status, to_status=to_status).count()
        == 1
    )


FORBIDDEN = [
    (from_status, to_status)
    for from_status in STATUSES
    for to_status in STATUSES
    if (from_status, to_status) not in TRANSITIONS
]


@pytest.mark.parametrize("from_status,to_status", FORBIDDEN)
def test_every_forbidden_move_is_refused(people, from_status, to_status):
    job = job_in_status(people, from_status)
    with pytest.raises(WorkflowError) as error:
        change_status(job, to_status, people.admin)
    assert error.value.code == "invalid_transition"


WRONG_ACTOR = [
    ("pending", "assigned", "driver_user"),
    ("assigned", "accepted", "dispatcher"),
    ("assigned", "accepted", "other_driver_user"),
    ("accepted", "picked_up", "dispatcher"),
    ("picked_up", "in_transit", "other_driver_user"),
    ("in_transit", "delivered", "admin"),
    ("in_transit", "failed", "dispatcher"),
    ("failed", "pending", "driver_user"),
    ("failed", "returned", "driver_user"),
    ("pending", "cancelled", "driver_user"),
    ("accepted", "cancelled", "driver_user"),
    ("assigned", "pending", "other_driver_user"),
]


@pytest.mark.parametrize("from_status,to_status,actor_name", WRONG_ACTOR)
def test_the_wrong_person_is_refused(people, from_status, to_status, actor_name):
    job = job_in_status(people, from_status)
    with pytest.raises(WorkflowError) as error:
        change_status(job, to_status, getattr(people, actor_name))
    assert error.value.code == "forbidden"


def test_a_person_from_another_company_is_refused(people, make_user):
    other = Company.objects.create(name="Other Logistics", slug="other-logistics")
    outsider = make_user("wf-outsider@example.com", "dispatcher", other)
    job = job_in_status(people, "pending")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "cancelled", outsider)
    assert error.value.code == "forbidden"


def test_a_customer_is_refused(people, make_user, company_a):
    customer = make_user("wf-customer@example.com", "customer", company_a)
    job = job_in_status(people, "pending")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "cancelled", customer)
    assert error.value.code == "forbidden"


def test_assigning_sets_the_driver(people):
    job = job_in_status(people, "pending")
    updated = change_status(job, "assigned", people.dispatcher, driver=people.driver)
    assert updated.driver == people.driver


def test_assigning_needs_a_driver(people):
    job = job_in_status(people, "pending")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "assigned", people.dispatcher)
    assert error.value.code == "driver_required"


def test_assigning_refuses_an_off_duty_driver(people):
    DriverProfile.objects.filter(pk=people.driver.pk).update(availability="off_duty")
    people.driver.refresh_from_db()
    job = job_in_status(people, "pending")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "assigned", people.dispatcher, driver=people.driver)
    assert error.value.code == "driver_unavailable"


def test_assigning_refuses_a_driver_of_another_company(people, make_user):
    other = Company.objects.create(name="Other Logistics", slug="other-logistics")
    stranger_user = make_user("wf-stranger@example.com", "driver", other)
    stranger = DriverProfile.objects.create(user=stranger_user, company=other)
    job = job_in_status(people, "pending")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "assigned", people.dispatcher, driver=stranger)
    assert error.value.code == "driver_invalid"


def test_rejecting_clears_the_driver(people):
    job = job_in_status(people, "assigned")
    updated = change_status(job, "pending", people.driver_user)
    assert updated.driver is None


def test_failing_needs_a_valid_reason(people):
    job = job_in_status(people, "in_transit")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "failed", people.driver_user)
    assert error.value.code == "reason_required"
    with pytest.raises(WorkflowError) as error:
        change_status(job, "failed", people.driver_user, reason="because")
    assert error.value.code == "reason_required"


def test_failing_with_other_needs_notes(people):
    job = job_in_status(people, "in_transit")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "failed", people.driver_user, reason="other")
    assert error.value.code == "notes_required"


def test_failing_records_the_failure(people):
    job = job_in_status(people, "in_transit")
    updated = change_status(
        job,
        "failed",
        people.driver_user,
        reason="wrong_address",
        note="No such street",
    )
    failure = FailedDelivery.objects.get(job=updated)
    assert failure.reason == "wrong_address"
    assert failure.attempt_number == 1
    assert failure.recorded_by == people.driver_user
    assert failure.event.to_status == "failed"


def test_starting_again_after_a_failure_begins_a_new_attempt(people):
    job = job_in_status(people, "failed")
    updated = change_status(job, "pending", people.dispatcher)
    assert updated.attempt_number == 2
    assert updated.driver is None


def test_delivery_sets_the_delivery_time(people):
    job = job_in_status(people, "in_transit")
    updated = change_status(job, "delivered", people.driver_user)
    assert updated.delivered_at is not None


def test_pickup_makes_the_driver_busy_and_delivery_frees_them(people):
    job = job_in_status(people, "accepted")
    job = change_status(job, "picked_up", people.driver_user)
    people.driver.refresh_from_db()
    assert people.driver.availability == "on_job"

    job = change_status(job, "in_transit", people.driver_user)
    change_status(job, "delivered", people.driver_user)
    people.driver.refresh_from_db()
    assert people.driver.availability == "available"


def test_a_refused_move_changes_nothing(people):
    job = job_in_status(people, "pending")
    events_before = job.events.count()
    with pytest.raises(WorkflowError):
        change_status(job, "delivered", people.admin)
    job.refresh_from_db()
    assert job.status == "pending"
    assert job.events.count() == events_before


def test_extra_inputs_are_refused(people):
    job = job_in_status(people, "assigned")
    with pytest.raises(WorkflowError) as error:
        change_status(job, "accepted", people.driver_user, driver=people.driver)
    assert error.value.code == "invalid_request"
    with pytest.raises(WorkflowError) as error:
        change_status(job, "accepted", people.driver_user, reason="wrong_address")
    assert error.value.code == "invalid_request"


def test_creating_a_job_writes_the_first_event(people):
    job = create_job(created_by=people.dispatcher, **JOB_FIELDS)
    event = job.events.get()
    assert event.from_status == ""
    assert event.to_status == "pending"
    assert event.actor == people.dispatcher


def test_only_admins_and_dispatchers_create_jobs(people):
    with pytest.raises(WorkflowError) as error:
        create_job(created_by=people.driver_user, **JOB_FIELDS)
    assert error.value.code == "forbidden"


def test_creating_a_job_refuses_fields_set_by_the_system(people):
    with pytest.raises(TypeError):
        create_job(created_by=people.dispatcher, status="delivered", **JOB_FIELDS)
    with pytest.raises(TypeError):
        create_job(created_by=people.dispatcher, company_id=999, **JOB_FIELDS)