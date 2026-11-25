import secrets

from django.core.exceptions import ValidationError
from django.db import models

# No 0, O, 1, I or L: they are easy to mix up when read aloud or on a phone.
TRACKING_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def generate_tracking_code() -> str:
    suffix = "".join(secrets.choice(TRACKING_ALPHABET) for _ in range(6))
    return f"DP-{suffix}"


class DeliveryJob(models.Model):
    """One parcel to deliver, from pickup to the end of its journey.

    IMPORTANT: never set `status` directly. In Step 3 we add
    `change_status()`, the only door that may change it.
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ASSIGNED = "assigned", "Assigned"
        ACCEPTED = "accepted", "Accepted"
        PICKED_UP = "picked_up", "Picked up"
        IN_TRANSIT = "in_transit", "In transit"
        DELIVERED = "delivered", "Delivered"
        FAILED = "failed", "Failed"
        RETURNED = "returned", "Returned"
        CANCELLED = "cancelled", "Cancelled"

    company = models.ForeignKey(
        "companies.Company",
        on_delete=models.PROTECT,
        related_name="delivery_jobs",
    )
    tracking_code = models.CharField(max_length=20, unique=True, editable=False)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    created_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="created_jobs",
    )

    pickup_address = models.TextField()
    pickup_contact_name = models.CharField(max_length=150)
    pickup_phone = models.CharField(max_length=20)
    dropoff_address = models.TextField()
    dropoff_contact_name = models.CharField(max_length=150)
    dropoff_phone = models.CharField(max_length=20)

    package_description = models.CharField(max_length=255)
    weight_kg = models.DecimalField(max_digits=8, decimal_places=2)
    # Entered by hand until maps arrive (Phase 9).
    distance_km = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True
    )

    driver = models.ForeignKey(
        "fleet.DriverProfile",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="jobs",
    )
    # What the customer pays, in naira. Empty for older jobs.
    delivery_fee = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    attempt_number = models.PositiveSmallIntegerField(default=1)
    scheduled_for = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["company", "status"]),
            models.Index(fields=["company", "created_at"]),
            models.Index(fields=["driver", "status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(weight_kg__gt=0),
                name="job_weight_positive",
            ),
            models.CheckConstraint(
                condition=models.Q(distance_km__isnull=True)
                | models.Q(distance_km__gte=0),
                name="job_distance_not_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(delivery_fee__isnull=True)
                | models.Q(delivery_fee__gte=0),
                name="job_fee_not_negative",
            ),
            models.CheckConstraint(
                condition=models.Q(attempt_number__gte=1),
                name="job_attempt_at_least_one",
            ),
        ]

    def __str__(self) -> str:
        return self.tracking_code

    def clean(self):
        super().clean()
        if self.driver_id and self.driver.company_id != self.company_id:
            raise ValidationError({"driver": "This driver belongs to another company."})
        if self.created_by_id and self.created_by.company_id != self.company_id:
            raise ValidationError(
                {"created_by": "This user belongs to another company."}
            )

    def save(self, *args, **kwargs):
        if not self.tracking_code:
            self.tracking_code = self._new_unique_code()
        # Always check the rules, even when saved from code and not a form.
        self.clean()
        super().save(*args, **kwargs)

    @staticmethod
    def _new_unique_code() -> str:
        for _ in range(10):
            code = generate_tracking_code()
            if not DeliveryJob.objects.filter(tracking_code=code).exists():
                return code
        raise RuntimeError("Could not make a unique tracking code.")


class JobEventQuerySet(models.QuerySet):
    """Blocks bulk changes, so the history cannot be rewritten."""

    def update(self, **kwargs):
        raise ValidationError("Job events can never be changed.")

    def bulk_update(self, objs, fields, batch_size=None):
        raise ValidationError("Job events can never be changed.")

    def delete(self):
        raise ValidationError("Job events can never be deleted.")


class JobEvent(models.Model):
    """One line in the ledger of a job. Written once, never changed."""

    job = models.ForeignKey(
        DeliveryJob,
        on_delete=models.PROTECT,
        related_name="events",
    )
    # Empty for the very first event (the job was just created).
    from_status = models.CharField(
        max_length=20, choices=DeliveryJob.Status.choices, blank=True
    )
    to_status = models.CharField(max_length=20, choices=DeliveryJob.Status.choices)
    actor = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="job_events",
    )
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = JobEventQuerySet.as_manager()

    class Meta:
        ordering = ["created_at", "id"]
        indexes = [models.Index(fields=["job", "created_at"])]

    def __str__(self) -> str:
        return f"{self.job} {self.from_status or '-'} -> {self.to_status}"

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValidationError("Job events can never be changed.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValidationError("Job events can never be deleted.")
    

class FailedDelivery(models.Model):
    """Why a delivery attempt failed. One row per failed attempt."""

    class Reason(models.TextChoices):
        CUSTOMER_UNAVAILABLE = "customer_unavailable", "Customer unavailable"
        WRONG_ADDRESS = "wrong_address", "Wrong address"
        CUSTOMER_REFUSED = "customer_refused", "Customer refused"
        PHONE_UNREACHABLE = "phone_unreachable", "Phone unreachable"
        VEHICLE_BREAKDOWN = "vehicle_breakdown", "Vehicle breakdown"
        PACKAGE_DAMAGED = "package_damaged", "Package damaged"
        OTHER = "other", "Other"

    job = models.ForeignKey(
        DeliveryJob,
        on_delete=models.PROTECT,
        related_name="failed_deliveries",
    )
    event = models.OneToOneField(
        JobEvent,
        on_delete=models.PROTECT,
        related_name="failed_delivery",
    )
    attempt_number = models.PositiveSmallIntegerField()
    reason = models.CharField(max_length=30, choices=Reason.choices)
    notes = models.TextField(blank=True)
    recorded_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="recorded_failures",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            # "Other" is not a reason by itself. Someone must explain.
            models.CheckConstraint(
                condition=~models.Q(reason="other") | ~models.Q(notes=""),
                name="failure_other_needs_notes",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.job} failed: {self.reason}"