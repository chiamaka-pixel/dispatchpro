from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView
from rest_framework.routers import SimpleRouter

from apps.accounts.views import UserViewSet
from config.health import health

router = SimpleRouter()
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("api/v1/health/", health, name="health"),
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/", include(router.urls)),
    path("api/v1/", include("apps.jobs.urls")),
    path("api/v1/", include("apps.fleet.urls")),
    path("api/v1/contact/", include("apps.inquiries.urls")),
    path("api/v1/team/", include("apps.accounts.team_urls")),
    path("api/v1/public/track/", include("apps.jobs.public_urls")),
    path("api/v1/reports/", include("apps.jobs.reports_urls")),
]