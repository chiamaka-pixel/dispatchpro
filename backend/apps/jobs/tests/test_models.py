import re

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError

from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob, JobEvent

pytestmark = pytest.mark.django_db


@pytest.fixture
def make_job(company_a, make_user):
    dispatcher = make_user("job-dispatcher@example.com", "dispatcher", company_a)

    def _make(**overrides):
        data = dict(
            company=company_a,
            created_by=dispatcher,
            pickup_address="12 Allen Avenue, Ikeja",
            pickup_contact_name="Ada",
            pickup_phone="08012345678",
            dropoff_address="5 Bode Thomas Street, Surulere",
            dropoff_contact_name="Bola",
            dropoff_phone="08087654321",
            package_description="Box of shoes",
            weight_kg="2.50",
        )
        data.update(overrides)
        return DeliveryJob.objects.create(**data)

    return _make


def test_new_job_starts_pending_with_a_tracking_code(make_job):
    job = make_job()
    assert job.status == DeliveryJob.Status.PENDING
    assert job.attempt_number == 1
    assert re.fullmatch(r"DP-[2-9A-HJKMNP-Z]{6}", job.tracking_code)


def test_tracking_codes_are_unique(make_job):
    codes = {make_job().tracking_code for _ in range(20)}
    assert len(codes) == 20


def test_weight_must_be_positive(make_job):
    with pytest.raises(IntegrityError), transaction.atomic():
        make_job(weight_kg="0")


def test_driver_must_belong_to_the_same_company(make_job, make_user):
    other = Company.objects.create(name="Other Logistics", slug="other-logistics")
    driver_user = make_user("other-driver@example.com", "driver", other)
    profile = DriverProfile.objects.create(user=driver_user, company=other)
    with pytest.raises(ValidationError):
        make_job(driver=profile)


def test_creator_must_belong_to_the_same_company(make_job, make_user):
    other = Company.objects.create(name="Other Logistics", slug="other-logistics")
    outsider = make_user("outsider@example.com", "dispatcher", other)
    with pytest.raises(ValidationError):
        make_job(created_by=outsider)


def test_job_event_cannot_be_changed(make_job):
    job = make_job()
    event = JobEvent.objects.create(
        job=job, to_status="pending", actor=job.created_by
    )
    event.note = "changed"
    with pytest.raises(ValidationError):
        event.save()


def test_job_event_cannot_be_deleted(make_job):
    job = make_job()
    event = JobEvent.objects.create(
        job=job, to_status="pending", actor=job.created_by
    )
    with pytest.raises(ValidationError):
        event.delete()
    with pytest.raises(ValidationError):
        JobEvent.objects.filter(pk=event.pk).delete()
    with pytest.raises(ValidationError):
        JobEvent.objects.filter(pk=event.pk).update(note="changed")
    assert JobEvent.objects.filter(pk=event.pk).exists()


def test_job_with_events_cannot_be_deleted(make_job):
    job = make_job()
    JobEvent.objects.create(job=job, to_status="pending", actor=job.created_by)
    with pytest.raises(ProtectedError):
        job.delete()