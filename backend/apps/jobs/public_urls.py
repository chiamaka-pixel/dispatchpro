from django.urls import path

from .public_views import PublicTrackView

urlpatterns = [
    path("<str:code>/", PublicTrackView.as_view(), name="public-track"),
]