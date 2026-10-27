from django.core.exceptions import ValidationError
from django.db import models

from apps.accounts.models import User


class DriverProfile(models.Model):
    """The file card of one driver: which company, licence, availability.

    A job will point to this card. Vehicles are added in Phase 4.
    """

    class Availability(models.TextChoices):
        AVAILABLE = "available", "Available"
        ON_JOB = "on_job", "On a job"
        OFF_DUTY = "off_duty", "Off duty"

    # PROTECT: a user or company that has a driver profile cannot be deleted
    # by mistake. Real-life: you cannot throw away a file card while parcels
    # still point to it.
    user = models.OneToOneField(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="driver_profile",
    )
    company = models.ForeignKey(
        "companies.Company",
        on_delete=models.PROTECT,
        related_name="driver_profiles",
    )
    license_number = models.CharField(max_length=50, blank=True)
    availability = models.CharField(
        max_length=20,
        choices=Availability.choices,
        default=Availability.OFF_DUTY,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["user__full_name"]
        indexes = [
            models.Index(fields=["company", "availability"]),
        ]

    def __str__(self) -> str:
        return f"{self.user.full_name} ({self.company})"

    def clean(self):
        super().clean()
        if not self.user_id or not self.company_id:
            return
        if self.user.role != User.Role.DRIVER:
            raise ValidationError({"user": "This user does not have the driver role."})
        if self.user.company_id != self.company_id:
            raise ValidationError({"user": "This user belongs to another company."})

    def save(self, *args, **kwargs):
        # Always check the rules, even when saved from code and not a form.
        self.clean()
        super().save(*args, **kwargs)