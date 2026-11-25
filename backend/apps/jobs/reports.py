from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin

from .models import DeliveryJob, FailedDelivery

MAX_DAYS = 366


def _bad(message):
    return Response(
        {"code": "invalid_dates", "message": message, "details": {}}, status=400
    )


def _parse(value):
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


class ReportSummaryView(APIView):
    """Counts for the admin's own company. Nothing here changes any data."""

    permission_classes = [IsAdmin]

    def get(self, request):
        raw_from = request.query_params.get("date_from")
        raw_to = request.query_params.get("date_to")
        date_to = _parse(raw_to) if raw_to else timezone.localdate()
        if date_to is None:
            return _bad("Use dates like 2026-11-25.")
        if raw_from:
            date_from = _parse(raw_from)
        else:
            date_from = date_to - timedelta(days=6)
        if date_from is None:
            return _bad("Use dates like 2026-11-25.")
        if date_from > date_to:
            return _bad("The start date must not be after the end date.")
        if (date_to - date_from).days >= MAX_DAYS:
            return _bad("Please choose a range of one year or less.")

        jobs = DeliveryJob.objects.filter(
            company=request.user.company,
            created_at__date__gte=date_from,
            created_at__date__lte=date_to,
        ).order_by()

        counts = dict(jobs.values_list("status").annotate(n=Count("id")))
        by_status = [
            {"status": value, "label": label, "count": counts.get(value, 0)}
            for value, label in DeliveryJob.Status.choices
        ]

        delivered = counts.get(DeliveryJob.Status.DELIVERED, 0)
        finished = (
            delivered
            + counts.get(DeliveryJob.Status.FAILED, 0)
            + counts.get(DeliveryJob.Status.RETURNED, 0)
        )
        delivery_rate = round(delivered * 100 / finished, 1) if finished else None

        drivers = (
            jobs.filter(driver__isnull=False)
            .values("driver_id", "driver__user__full_name")
            .annotate(
                total=Count("id"),
                delivered=Count("id", filter=Q(status=DeliveryJob.Status.DELIVERED)),
                failed=Count("id", filter=Q(status=DeliveryJob.Status.FAILED)),
            )
            .order_by("-delivered", "-total")
        )
        by_driver = [
            {
                "driver_id": row["driver_id"],
                "driver_name": row["driver__user__full_name"],
                "total": row["total"],
                "delivered": row["delivered"],
                "failed": row["failed"],
            }
            for row in drivers
        ]

        labels = dict(FailedDelivery.Reason.choices)
        reasons = (
            FailedDelivery.objects.filter(job__in=jobs)
            .order_by()
            .values("reason")
            .annotate(count=Count("id"))
            .order_by("-count")
        )
        failure_reasons = [
            {
                "reason": row["reason"],
                "label": labels.get(row["reason"], row["reason"]),
                "count": row["count"],
            }
            for row in reasons
        ]

        distance = jobs.filter(status=DeliveryJob.Status.DELIVERED).aggregate(
            total=Sum("distance_km")
        )["total"]

        return Response(
            {
                "date_from": date_from.isoformat(),
                "date_to": date_to.isoformat(),
                "total_jobs": sum(counts.values()),
                "by_status": by_status,
                "delivery_rate": delivery_rate,
                "by_driver": by_driver,
                "failure_reasons": failure_reasons,
                "delivered_distance_km": float(distance or 0),
                **_fee_summary(jobs),
            }
        )


def _fee_summary(jobs):
    """Money of delivered jobs. Delivered jobs saved without a fee are counted
    (not guessed), so the owner knows when the total is not complete."""
    delivered = jobs.filter(status=DeliveryJob.Status.DELIVERED)
    total = delivered.aggregate(total=Sum("delivery_fee"))["total"] or Decimal("0")
    return {
        "delivered_fees": f"{total:.2f}",
        "delivered_without_fee": delivered.filter(delivery_fee__isnull=True).count(),
    }