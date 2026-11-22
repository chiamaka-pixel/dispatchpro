from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .invitation_views import _error
from .password_reset import find_user_for_reset, send_reset_email
from .throttling import (
    PasswordResetConfirmThrottle,
    PasswordResetEmailThrottle,
    PasswordResetIpThrottle,
    PasswordResetLinkThrottle,
)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(max_length=40)
    token = serializers.CharField(max_length=100)
    password = serializers.CharField(
        max_length=128, write_only=True, trim_whitespace=False
    )


class PasswordResetRequestView(APIView):
    """Public. The answer is the same whether the email exists or not."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [PasswordResetEmailThrottle, PasswordResetIpThrottle]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        send_reset_email(serializer.validated_data["email"])
        return Response(
            {
                "message": "If that email has an account, we sent a link. "
                "It works once and expires in 1 hour."
            }
        )


class PasswordResetConfirmView(APIView):
    """Public. Sets a new password if the link is good."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [PasswordResetLinkThrottle, PasswordResetConfirmThrottle]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = find_user_for_reset(data["uid"], data["token"])
        if user is None:
            return _error(
                "invalid_reset_link",
                "This link cannot be used. Ask for a new one.",
            )
        try:
            validate_password(data["password"], user)
        except DjangoValidationError as error:
            return _error("weak_password", " ".join(error.messages))

        if user.check_password(data["password"]):
            # Same code as other password errors, so the page already shows the message.
            return _error(
                "weak_password",
                "You cannot use your old password. Please choose a different one.",
            )

        user.set_password(data["password"])
        user.save(update_fields=["password"])
        return Response({"message": "Your password has been changed."})