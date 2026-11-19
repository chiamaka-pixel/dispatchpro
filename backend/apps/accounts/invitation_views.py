from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.jobs.validators import normalize_ng_phone

from .invitations import (
    INVITE_DAYS,
    InvitationError,
    accept_invitation,
    create_invitation,
    find_valid_invitation,
)
from .models import User
from .permissions import IsAdmin
from .throttling import InviteCreateThrottle, InvitePublicThrottle


def _error(code: str, message: str, http_status: int = status.HTTP_400_BAD_REQUEST):
    return Response(
        {"code": code, "message": message, "details": {}}, status=http_status
    )


def _bad_link():
    return _error(
        "invalid_invitation",
        "This link cannot be used. Ask your company admin for a new one.",
    )


class InvitationCreateSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    # An admin can invite dispatchers and drivers only.
    role = serializers.ChoiceField(
        choices=[(User.Role.DISPATCHER, "Dispatcher"), (User.Role.DRIVER, "Driver")]
    )


class InvitationLookupSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=200)


class InvitationAcceptSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=200)
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(
        max_length=20, required=False, allow_blank=True, default=""
    )
    password = serializers.CharField(
        max_length=128, write_only=True, trim_whitespace=False
    )

    def validate_phone(self, value):
        return normalize_ng_phone(value) if value else ""


class InvitationCreateView(APIView):
    """An admin invites a dispatcher or a driver into their own company."""

    permission_classes = [IsAdmin]
    throttle_classes = [InviteCreateThrottle]

    def post(self, request):
        serializer = InvitationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            invitation, raw_token = create_invitation(
                company=request.user.company,
                email=serializer.validated_data["email"],
                role=serializer.validated_data["role"],
                created_by=request.user,
            )
        except InvitationError:
            # One message for every reason, so it does not reveal who has an account.
            return _error(
                "cannot_invite",
                "This email cannot be invited. It may already have an account.",
            )
        return Response(
            {
                "email": invitation.email,
                "role": invitation.role,
                "expires_at": invitation.expires_at,
                "valid_days": INVITE_DAYS,
                # The only time the secret is shown. It is not saved.
                "token": raw_token,
            },
            status=status.HTTP_201_CREATED,
        )


class InvitationLookupView(APIView):
    """Public. Says whose link this is, or that it cannot be used."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [InvitePublicThrottle]

    def post(self, request):
        serializer = InvitationLookupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invitation = find_valid_invitation(serializer.validated_data["token"])
        if invitation is None:
            return _bad_link()
        return Response(
            {
                "email": invitation.email,
                "role": invitation.role,
                "company_name": invitation.company.name,
            }
        )


class InvitationAcceptView(APIView):
    """Public. Creates the account. Does not sign the person in."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [InvitePublicThrottle]

    def post(self, request):
        serializer = InvitationAcceptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        invitation = find_valid_invitation(data["token"])
        if invitation is None:
            return _bad_link()

        # Django's own password rules, with the person's details in view.
        candidate = User(email=invitation.email, full_name=data["full_name"])
        try:
            validate_password(data["password"], candidate)
        except DjangoValidationError as error:
            return _error("weak_password", " ".join(error.messages))

        try:
            user = accept_invitation(
                raw_token=data["token"],
                full_name=data["full_name"],
                phone=data["phone"],
                password=data["password"],
            )
        except InvitationError:
            return _bad_link()
        return Response(
            {"email": user.email, "role": user.role},
            status=status.HTTP_201_CREATED,
        )