from decimal import Decimal

from rest_framework import serializers

from apps.accounts.models import User
from apps.fleet.models import DriverProfile

from .models import DeliveryJob, FailedDelivery, JobEvent
from .validators import normalize_ng_phone


class DriverSummarySerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = DriverProfile
        fields = ("id", "full_name", "availability")
        read_only_fields = fields


class JobEventSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.full_name", read_only=True)
    failure_reason = serializers.SerializerMethodField()

    class Meta:
        model = JobEvent
        fields = (
            "id",
            "from_status",
            "to_status",
            "actor_name",
            "note",
            "failure_reason",
            "created_at",
        )
        read_only_fields = fields

    def get_failure_reason(self, event):
        failure = getattr(event, "failed_delivery", None)
        return failure.reason if failure else None


class JobSerializer(serializers.ModelSerializer):
    """What a job looks like when we send it out. Everything is read-only."""

    driver = DriverSummarySerializer(read_only=True)

    class Meta:
        model = DeliveryJob
        fields = (
            "id",
            "tracking_code",
            "status",
            "pickup_address",
            "pickup_contact_name",
            "pickup_phone",
            "dropoff_address",
            "dropoff_contact_name",
            "dropoff_phone",
            "package_description",
            "weight_kg",
            "distance_km",
            "delivery_fee",
            "driver",
            "attempt_number",
            "scheduled_for",
            "delivered_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def to_representation(self, job):
        data = super().to_representation(job)
        # Money is for the office only. Drivers never see the fee.
        request = self.context.get("request")
        if request is not None and (
            getattr(request.user, "role", None) == User.Role.DRIVER
        ):
            data.pop("delivery_fee", None)
        return data


class JobDetailSerializer(JobSerializer):
    events = JobEventSerializer(many=True, read_only=True)

    class Meta(JobSerializer.Meta):
        fields = JobSerializer.Meta.fields + ("events",)
        read_only_fields = fields


class JobCreateSerializer(serializers.ModelSerializer):
    """What a dispatcher may send. Nothing else is accepted."""

    def validate_pickup_phone(self, value):
        return normalize_ng_phone(value)

    def validate_dropoff_phone(self, value):
        return normalize_ng_phone(value)

    class Meta:
        model = DeliveryJob
        fields = (
            "pickup_address",
            "pickup_contact_name",
            "pickup_phone",
            "dropoff_address",
            "dropoff_contact_name",
            "dropoff_phone",
            "package_description",
            "weight_kg",
            "distance_km",
            "delivery_fee",
            "scheduled_for",
        )
        extra_kwargs = {
            "weight_kg": {"min_value": Decimal("0.01")},
            "distance_km": {"min_value": Decimal("0")},
            "delivery_fee": {"min_value": Decimal("0")},
        }


class TransitionSerializer(serializers.Serializer):
    to_status = serializers.ChoiceField(choices=DeliveryJob.Status.choices)
    note = serializers.CharField(required=False, allow_blank=True, default="")
    reason = serializers.ChoiceField(
        choices=FailedDelivery.Reason.choices,
        required=False,
        allow_blank=True,
        default="",
    )


class AssignSerializer(serializers.Serializer):
    driver_id = serializers.IntegerField()
    note = serializers.CharField(required=False, allow_blank=True, default="")