from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .invitation_views import (
    InvitationAcceptView,
    InvitationCreateView,
    InvitationLookupView,
)
from .views import LoginView, MeView

urlpatterns = [
    path("login/", LoginView.as_view(), name="auth-login"),
    path("refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("invitations/", InvitationCreateView.as_view(), name="invitation-create"),
    path(
        "invitations/lookup/",
        InvitationLookupView.as_view(),
        name="invitation-lookup",
    ),
    path(
        "invitations/accept/",
        InvitationAcceptView.as_view(),
        name="invitation-accept",
    ),
]