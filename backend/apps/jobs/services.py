from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.fleet.models import DriverProfile

from .models import DeliveryJob, FailedDelivery, JobEvent
from .workflow import DISPATCH, DRIVER, TRANSITIONS, WorkflowError

Status = DeliveryJob.Status

# Fields that only our own code may set. A caller can never choose them.
_SET_BY_SYSTEM = {
    "company",
    "company_id",
    "status",
    "tracking_code",
    "driver",
    "driver_id",
    "created_by",
    "created_by_id",
    "attempt_number",
    "delivered_at",
}


def _may_do(job, actor, allowed) -> bool:
    # A person can only touch jobs of their own company.
    if actor.company_id is None or actor.company_id != job.company_id:
        return False
    if DISPATCH in allowed and actor.role in (User.Role.ADMIN, User.Role.DISPATCHER):
        return True
    if DRIVER in allowed and actor.role == User.Role.DRIVER:
        return job.driver_id is not None and job.driver.user_id == actor.id
    return False


def _check_driver(job, driver) -> None:
    if driver is None:
        raise WorkflowError("driver_required", "Choose a driver for this job.")
    if driver.company_id != job.company_id:
        raise WorkflowError("driver_invalid", "This driver belongs to another company.")
    if driver.availability == DriverProfile.Availability.OFF_DUTY:
        raise WorkflowError("driver_unavailable", "This driver is off duty.")


def _check_failure(reason, note) -> None:
    if reason not in FailedDelivery.Reason.values:
        raise WorkflowError(
            "reason_required", "Choose a reason for the failed delivery."
        )
    if reason == FailedDelivery.Reason.OTHER and not note.strip():
        raise WorkflowError("notes_required", "Please explain what happened.")


def _set_availability(driver, availability) -> None:
    driver.availability = availability
    driver.save(update_fields=["availability", "updated_at"])


def _free_driver_if_idle(driver) -> None:
    still_busy = DeliveryJob.objects.filter(
        driver=driver, status__in=[Status.PICKED_UP, Status.IN_TRANSIT]
    ).exists()
    if not still_busy and driver.availability == DriverProfile.Availability.ON_JOB:
        _set_availability(driver, DriverProfile.Availability.AVAILABLE)


@transaction.atomic
def create_job(*, created_by, **fields) -> DeliveryJob:
    """The only way to make a job. It also writes the first event."""
    blocked = _SET_BY_SYSTEM & fields.keys()
    if blocked:
        raise TypeError(f"These fields are set by the system: {sorted(blocked)}")
    if created_by.company_id is None or created_by.role not in (
        User.Role.ADMIN,
        User.Role.DISPATCHER,
    ):
        raise WorkflowError(
            "forbidden", "Only admins and dispatchers can create jobs."
        )

    # The company always comes from the person, never from the input.
    job = DeliveryJob.objects.create(
        company_id=created_by.company_id, created_by=created_by, **fields
    )
    JobEvent.objects.create(
        job=job,
        from_status="",
        to_status=job.status,
        actor=created_by,
        note="Job created.",
    )
    return job


@transaction.atomic
def change_status(
    job, to_status, actor, *, note="", reason="", driver=None
) -> DeliveryJob:
    """The ONLY door that may change a job's status.

    Either everything happens (new status, event, side effects) or nothing.
    """
    # Lock this job until we finish, so two people cannot change it at the
    # same moment.
    job = DeliveryJob.objects.select_for_update().get(pk=job.pk)
    from_status = job.status

    allowed = TRANSITIONS.get((from_status, to_status))
    if allowed is None:
        raise WorkflowError(
            "invalid_transition",
            f"A job cannot move from '{from_status}' to '{to_status}'.",
        )
    if not _may_do(job, actor, allowed):
        raise WorkflowError("forbidden", "You are not allowed to make this change.")

    if driver is not None and to_status != Status.ASSIGNED:
        raise WorkflowError(
            "invalid_request", "A driver can only be given when assigning a job."
        )
    if reason and to_status != Status.FAILED:
        raise WorkflowError(
            "invalid_request", "A reason can only be given when a delivery fails."
        )

    if to_status == Status.ASSIGNED:
        _check_driver(job, driver)
        job.driver = driver
    elif to_status == Status.FAILED:
        _check_failure(reason, note)
    elif to_status == Status.PENDING:
        # Rejected, unassigned, or a failed job started again: it needs a
        # new driver.
        job.driver = None
        if from_status == Status.FAILED:
            job.attempt_number += 1
    elif to_status == Status.DELIVERED:
        job.delivered_at = timezone.now()

    job.status = to_status
    job.save()

    event = JobEvent.objects.create(
        job=job,
        from_status=from_status,
        to_status=to_status,
        actor=actor,
        note=note,
    )
    if to_status == Status.FAILED:
        FailedDelivery.objects.create(
            job=job,
            event=event,
            attempt_number=job.attempt_number,
            reason=reason,
            notes=note,
            recorded_by=actor,
        )

    if to_status == Status.PICKED_UP:
        _set_availability(job.driver, DriverProfile.Availability.ON_JOB)
    elif to_status in (Status.DELIVERED, Status.FAILED):
        _free_driver_if_idle(job.driver)

    return job

# Facts a dispatcher may fix after a job exists. Never status, driver,
# tracking code, company or who created it: those have their own doors.
EDITABLE_FIELDS = {
    "pickup_address",
    "pickup_contact_name",
    "pickup_phone",
    "dropoff_address",
    "dropoff_contact_name",
    "dropoff_phone",
    "package_description",
    "weight_kg",
    "distance_km",
    "scheduled_for",
    "delivery_fee",
}
EDITABLE_STATUSES = (Status.PENDING, Status.ASSIGNED)


def _show(value) -> str:
    if value is None or value == "":
        return "empty"
    text = str(value)
    return text if len(text) <= 60 else text[:57] + "..."


@transaction.atomic
def edit_job(job, actor, **fields) -> DeliveryJob:
    """The ONLY door for fixing the facts of a job.

    Allowed for the admins and dispatchers of the job's company, and only
    while the job is Pending or Assigned. Every real change is written in the
    job's history, so the owner can see who changed what.
    """
    unknown = set(fields) - EDITABLE_FIELDS
    if unknown:
        raise TypeError(f"These fields cannot be edited: {sorted(unknown)}")

    # Lock this job until we finish, so two people cannot edit it together.
    job = DeliveryJob.objects.select_for_update().get(pk=job.pk)
    if not _may_do(job, actor, frozenset({DISPATCH})):
        raise WorkflowError(
            "forbidden", "Only admins and dispatchers of this company can edit jobs."
        )
    if job.status not in EDITABLE_STATUSES:
        raise WorkflowError(
            "job_locked", "A job can only be edited while it is Pending or Assigned."
        )

    changes = []
    for name, new_value in fields.items():
        old_value = getattr(job, name)
        if old_value != new_value:
            label = name.replace("_", " ")
            changes.append(f"{label} {_show(old_value)} to {_show(new_value)}")
            setattr(job, name, new_value)
    if not changes:
        return job

    job.save()
    JobEvent.objects.create(
        job=job,
        from_status=job.status,
        to_status=job.status,
        actor=actor,
        note="Edited: " + "; ".join(changes),
    )
    return job