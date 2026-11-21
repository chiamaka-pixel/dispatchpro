from django.core.cache import cache
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import BaseThrottle
from rest_framework.views import APIView

from .models import DeliveryJob

# Only WRONG guesses are counted. See the note in the answer to Julia.
MAX_WRONG_GUESSES = 60
WINDOW_SECONDS = 3600
MAX_CODE_LENGTH = 20  # same as the tracking_code column


def _error(code, message, status):
    return Response({"code": code, "message": message, "details": {}}, status=status)


class PublicTrackView(APIView):
    """Public door: a customer looks up one delivery by its tracking code.

    Returns only safe facts. No phone numbers, addresses, names, package
    description, fee or driver.
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request, code):
        ident = BaseThrottle().get_ident(request)
        key = f"track-wrong:{ident}"

        if cache.get(key, 0) >= MAX_WRONG_GUESSES:
            return _error(
                "throttled",
                "Too many tries. Please wait a while and try again.",
                429,
            )

        code = (code or "").strip()
        job = None
        if 0 < len(code) <= MAX_CODE_LENGTH:
            job = (
                DeliveryJob.objects.select_related("company")
                .filter(tracking_code__iexact=code)
                .first()
            )

        if job is None:
            cache.add(key, 0, timeout=WINDOW_SECONDS)
            try:
                cache.incr(key)
            except ValueError:
                cache.set(key, 1, timeout=WINDOW_SECONDS)
            return _error(
                "not_found", "We could not find a delivery with that code.", 404
            )

        labels = dict(DeliveryJob.Status.choices)
        timeline = [
            {
                "status": event.to_status,
                "label": labels.get(event.to_status, event.to_status),
                "at": event.created_at,
            }
            for event in job.events.order_by("created_at", "id")
        ]
        return Response(
            {
                "tracking_code": job.tracking_code,
                "status": job.status,
                "status_label": labels.get(job.status, job.status),
                "company_name": job.company.name,
                "support_phone": job.company.phone,
                "timeline": timeline,
            }
        )