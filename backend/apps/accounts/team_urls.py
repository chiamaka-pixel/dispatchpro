from django.urls import path

from .team_reset import ResetLinkView
from .team_views import (
    DeactivateMemberView,
    PendingInvitationsView,
    ReactivateMemberView,
    RenewInvitationView,
    TeamListView,
)

urlpatterns = [
    path("", TeamListView.as_view(), name="team-list"),
    path("<int:pk>/deactivate/", DeactivateMemberView.as_view(), name="team-deactivate"),
    path("<int:pk>/reactivate/", ReactivateMemberView.as_view(), name="team-reactivate"),
    path("<int:pk>/reset-link/", ResetLinkView.as_view(), name="team-reset-link"),
    path("invitations/", PendingInvitationsView.as_view(), name="team-invitations"),
    path(
        "invitations/<int:pk>/renew/",
        RenewInvitationView.as_view(),
        name="team-invitation-renew",
    ),
]