"""An admin makes a one-time password reset link for a person of their company."""

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .permissions import IsAdmin
from .throttling import InviteCreateThrottle


def _error(code: str, message: str, http_status: int):
    return Response(
        {"code": code, "message": message, "details": {}}, status=http_status
    )


class ResetLinkView(APIView):
    """Dispatchers and drivers only. The secret is shown once and not saved.

    It is the same kind of link as the "forgot password" email, so the same
    reset page accepts it: it works once and expires with
    PASSWORD_RESET_TIMEOUT.
    """

    permission_classes = [IsAdmin]
    throttle_classes = [InviteCreateThrottle]

    def post(self, request, pk):
        member = User.objects.filter(
            pk=pk, company_id=request.user.company_id
        ).first()
        if member is None:
            return _error("not_found", "This person was not found.", 404)
        if member.pk == request.user.pk:
            return _error(
                "cannot_reset_self",
                "To change your own password, use Forgot password on the sign-in page.",
                status.HTTP_409_CONFLICT,
            )
        if member.role not in (User.Role.DISPATCHER, User.Role.DRIVER):
            return _error(
                "cannot_reset_admin",
                "Admin passwords are reset by the platform owner.",
                status.HTTP_409_CONFLICT,
            )
        if not member.is_active:
            return _error(
                "person_inactive",
                "This person is deactivated. Reactivate them first.",
                status.HTTP_409_CONFLICT,
            )

        return Response(
            {
                "email": member.email,
                "uid": urlsafe_base64_encode(force_bytes(member.pk)),
                "token": default_token_generator.make_token(member),
                "valid_minutes": settings.PASSWORD_RESET_TIMEOUT // 60,
            },
            status=status.HTTP_201_CREATED,
        )