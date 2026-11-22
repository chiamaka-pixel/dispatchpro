"""A signed-in person changes their own password."""

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .invitation_views import _error


class ChangePasswordThrottle(SimpleRateThrottle):
    """Limits tries per signed-in person, so a stolen session cannot guess
    the current password."""

    scope = "change_password"
    rate = "10/hour"

    def get_cache_key(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return None
        return self.cache_format % {"scope": self.scope, "ident": request.user.pk}


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(
        max_length=128, write_only=True, trim_whitespace=False
    )
    new_password = serializers.CharField(
        max_length=128, write_only=True, trim_whitespace=False
    )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ChangePasswordThrottle]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user

        # Status 400, not 401: a 401 would make the website sign the person out.
        if not user.check_password(data["current_password"]):
            return _error("wrong_password", "Your current password is not correct.")
        if data["new_password"] == data["current_password"]:
            # Same code as other password errors, so the pages already show it.
            return _error(
                "weak_password",
                "You cannot use your old password. Please choose a different one.",
            )
        try:
            validate_password(data["new_password"], user)
        except DjangoValidationError as error:
            return _error("weak_password", " ".join(error.messages))

        user.set_password(data["new_password"])
        user.save(update_fields=["password"])
        return Response({"message": "Your password has been changed."})