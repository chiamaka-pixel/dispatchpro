import logging

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ContactMessage
from .notify import notify_new_message
from .serializers import ContactSerializer
from .throttling import ContactIpThrottle

logger = logging.getLogger(__name__)

THANKS = "Thank you. We received your message and will reply soon."


class ContactView(APIView):
    """Public door: anyone can send a message. No login, no cookies."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ContactIpThrottle]

    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Honeypot filled in = a robot. Say thanks, save nothing.
        if data.get("website"):
            return Response({"message": THANKS}, status=status.HTTP_201_CREATED)

        saved = ContactMessage.objects.create(
            name=data["name"],
            company=data["company"],
            contact=data["contact"],
            message=data["message"],
            ip_address=request.META.get("REMOTE_ADDR") or None,
        )

        # The message is already saved. An email problem must never lose it.
        try:
            notify_new_message(saved)
        except Exception:
            logger.warning("Contact notification failed unexpectedly.")

        return Response({"message": THANKS}, status=status.HTTP_201_CREATED)