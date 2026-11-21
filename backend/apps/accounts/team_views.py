from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .invitations import INVITE_DAYS, InvitationError, create_invitation
from .models import Invitation, User
from .permissions import IsAdmin
from .team import TeamError, deactivate_member, reactivate_member
from .throttling import InviteCreateThrottle


def _error(code: str, message: str, http_status: int):
    return Response(
        {"code": code, "message": message, "details": {}}, status=http_status
    )


class TeamMemberSerializer(serializers.ModelSerializer):
    is_you = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "email", "full_name", "phone", "role", "is_active", "is_you")
        read_only_fields = fields

    def get_is_you(self, obj) -> bool:
        request = self.context.get("request")
        return request is not None and obj.pk == request.user.pk


def _member_or_none(request, pk):
    # Only people of the admin's own company can be found.
    return User.objects.filter(pk=pk, company_id=request.user.company_id).first()


class TeamListView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        members = User.objects.filter(company_id=request.user.company_id).order_by(
            "full_name", "id"
        )
        data = TeamMemberSerializer(
            members, many=True, context={"request": request}
        ).data
        return Response(data)


class _MemberActionView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        member = _member_or_none(request, pk)
        if member is None:
            return _error("not_found", "This person was not found.", 404)
        try:
            member = self.act(request, member)
        except TeamError as error:
            return _error(error.code, error.message, status.HTTP_409_CONFLICT)
        return Response(
            TeamMemberSerializer(member, context={"request": request}).data
        )


class DeactivateMemberView(_MemberActionView):
    def act(self, request, member):
        return deactivate_member(actor=request.user, member=member)


class ReactivateMemberView(_MemberActionView):
    def act(self, request, member):
        return reactivate_member(member=member)


class PendingInvitationsView(APIView):
    """Invitations that were not accepted yet. Newest one per email."""

    permission_classes = [IsAdmin]

    def get(self, request):
        now = timezone.now()
        invitations = Invitation.objects.filter(
            company_id=request.user.company_id, accepted_at__isnull=True
        ).order_by("-id")

        newest = {}
        for invitation in invitations:
            newest.setdefault(invitation.email.lower(), invitation)

        has_account = {
            email.lower()
            for email in User.objects.filter(email__in=list(newest)).values_list(
                "email", flat=True
            )
        }
        items = [
            {
                "id": invitation.id,
                "email": invitation.email,
                "role": invitation.role,
                "expires_at": invitation.expires_at,
                "expired": invitation.expires_at <= now,
            }
            for email, invitation in newest.items()
            if email not in has_account
        ]
        return Response(items)


class RenewInvitationView(APIView):
    """Makes a NEW link. The old link stops working."""

    permission_classes = [IsAdmin]
    throttle_classes = [InviteCreateThrottle]

    def post(self, request, pk):
        old = Invitation.objects.filter(
            pk=pk, company_id=request.user.company_id, accepted_at__isnull=True
        ).first()
        if old is None:
            return _error("not_found", "This invitation was not found.", 404)
        try:
            invitation, raw_token = create_invitation(
                company=request.user.company,
                email=old.email,
                role=old.role,
                created_by=request.user,
            )
        except InvitationError:
            return _error(
                "cannot_invite",
                "This email already has an account, so it cannot be invited again.",
                status.HTTP_409_CONFLICT,
            )
        return Response(
            {
                "id": invitation.id,
                "email": invitation.email,
                "role": invitation.role,
                "expires_at": invitation.expires_at,
                "valid_days": INVITE_DAYS,
                # The only time the secret is shown. It is not saved.
                "token": raw_token,
            },
            status=status.HTTP_201_CREATED,
        )