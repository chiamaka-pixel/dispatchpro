import django_filters

from .models import DeliveryJob


class JobFilter(django_filters.FilterSet):
    """What the job board can filter by. Dates are Lagos dates."""

    search = django_filters.CharFilter(
        field_name="tracking_code", lookup_expr="icontains"
    )
    driver = django_filters.NumberFilter(field_name="driver_id")
    created_from = django_filters.DateFilter(
        field_name="created_at", lookup_expr="date__gte"
    )
    created_to = django_filters.DateFilter(
        field_name="created_at", lookup_expr="date__lte"
    )

    class Meta:
        model = DeliveryJob
        fields = ["status", "tracking_code"]