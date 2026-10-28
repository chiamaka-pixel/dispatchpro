from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import DriverJobListView, JobViewSet

router = SimpleRouter()
router.register("jobs", JobViewSet, basename="job")

urlpatterns = [
    path("driver/jobs/", DriverJobListView.as_view(), name="driver-jobs"),
    *router.urls,
]