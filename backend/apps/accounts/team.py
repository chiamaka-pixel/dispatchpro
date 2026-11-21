"""Managing the people of one company (deactivate, reactivate)."""

from .models import User
from apps.jobs.models import DeliveryJob

# A driver with a job in one of these statuses must not be deactivated yet.
IN_PROGRESS = ("assigned", "accepted", "picked_up", "in_transit", "failed")


class TeamError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


def deactivate_member(*, actor, member):
    """Stops a person from signing in. Their history stays."""
    if member.pk == actor.pk:
        raise TeamError(
            "cannot_deactivate_self", "You cannot deactivate your own account."
        )
    if (
        member.role == User.Role.DRIVER
        and DeliveryJob.objects.filter(
            driver__user=member, status__in=IN_PROGRESS
        ).exists()
    ):
        raise TeamError(
            "driver_has_jobs",
            "This driver still has jobs in progress. Reassign them first, then try again.",
        )
    if member.is_active:
        member.is_active = False
        member.save(update_fields=["is_active", "updated_at"])
    return member


def reactivate_member(*, member):
    if not member.is_active:
        member.is_active = True
        member.save(update_fields=["is_active", "updated_at"])
    return member