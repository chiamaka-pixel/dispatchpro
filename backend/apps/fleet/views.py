from django.shortcuts import render
from django.db.models import Count, Q
from rest_framework import mixins, viewsets

from apps.accounts.permissions import IsAdminOrDispatcher
from apps.companies.tenancy import CompanyScopedMixin

from .models import DriverProfile
from .serializers import DriverListSerializer

# A job counts as "on the driver's plate" in these statuses.
ACTIVE_STATUSES = ["assigned", "accepted", "picked_up", "in_transit"]


class DriverViewSet(
    CompanyScopedMixin, mixins.ListModelMixin, viewsets.GenericViewSet
):
    """Drivers of the signed-in user's company, for the assign dialog."""

    queryset = (
        DriverProfile.objects.select_related("user")
        .filter(user__is_active=True)
        .annotate(
            active_jobs=Count("jobs", filter=Q(jobs__status__in=ACTIVE_STATUSES))
        )
        .order_by("user__full_name")
    )
    serializer_class = DriverListSerializer
    permission_classes = [IsAdminOrDispatcher]
    filterset_fields = ("availability",)