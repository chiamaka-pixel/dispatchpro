from django.db.models import Count, Prefetch, Q
from django.utils import timezone
from rest_framework import generics, mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.models import User
from apps.accounts.permissions import IsAdminOrDispatcher, IsDriver
from apps.companies.tenancy import CompanyScopedMixin
from apps.fleet.models import DriverProfile

from .filters import JobFilter
from .models import DeliveryJob, FailedDelivery, JobEvent
from .serializers import (
    AssignSerializer,
    JobCreateSerializer,
    JobDetailSerializer,
    JobSerializer,
    TransitionSerializer,
)
from .services import change_status, create_job, edit_job
from .workflow import WorkflowError

# Most problems are "400: your request is incomplete". These two are special.
STATUS_FOR_CODE = {
    "invalid_transition": 409,
    "forbidden": 403,
    "job_locked": 409,
}


def workflow_error_response(error: WorkflowError) -> Response:
    """Turns a refused change into our standard error shape."""
    return Response(
        {"code": error.code, "message": error.message, "details": {}},
        status=STATUS_FOR_CODE.get(error.code, 400),
    )


class JobViewSet(
    CompanyScopedMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Jobs of the signed-in user's company.

    Drivers only ever see the jobs assigned to them. Nothing here sets a
    status directly: every change goes through `change_status`.
    """

    queryset = DeliveryJob.objects.select_related("driver__user").order_by(
        "-created_at"
    )
    filterset_class = JobFilter

    def get_permissions(self):
        if self.action in ("retrieve", "transition"):
            classes = [IsAdminOrDispatcher | IsDriver]
        else:
            classes = [IsAdminOrDispatcher]
        return [permission() for permission in classes]

    def get_serializer_class(self):
        return {
            "create": JobCreateSerializer,
            "retrieve": JobDetailSerializer,
            "assign": AssignSerializer,
            "transition": TransitionSerializer,
        }.get(self.action, JobSerializer)

    def get_queryset(self):
        queryset = super().get_queryset()  # already limited to the company
        if getattr(self, "swagger_fake_view", False):
            return queryset
        if getattr(self.request.user, "role", None) == User.Role.DRIVER:
            queryset = queryset.filter(driver__user=self.request.user)
        if self.action == "retrieve":
            queryset = queryset.prefetch_related(
                Prefetch(
                    "events",
                    queryset=JobEvent.objects.select_related(
                        "actor", "failed_delivery"
                    ).order_by("created_at", "id"),
                )
            )
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = JobCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            job = create_job(created_by=request.user, **serializer.validated_data)
        except WorkflowError as error:
            return workflow_error_response(error)
        return Response(
            JobDetailSerializer(job, context={"request": request}).data,
            status=201,
        )

    @action(detail=False, methods=["get"])
    def summary(self, request):
        """The four numbers for the cards at the top of the job board."""
        today = timezone.localdate()
        numbers = self.get_queryset().aggregate(
            total=Count("id"),
            in_transit=Count("id", filter=Q(status=DeliveryJob.Status.IN_TRANSIT)),
            delivered_today=Count(
                "id",
                filter=Q(
                    status=DeliveryJob.Status.DELIVERED, delivered_at__date=today
                ),
            ),
        )
        # Failures recorded today, even if the job was started again since.
        numbers["failed_today"] = FailedDelivery.objects.filter(
            job__company_id=request.user.company_id, created_at__date=today
        ).count()
        return Response(numbers)

    @action(detail=True, methods=["post"])
    def assign(self, request, pk=None):
        job = self.get_object()
        serializer = AssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # Look the driver up inside the user's own company only.
        driver = DriverProfile.objects.filter(
            pk=serializer.validated_data["driver_id"],
            company_id=request.user.company_id,
        ).first()
        if driver is None:
            return workflow_error_response(
                WorkflowError("driver_invalid", "This driver was not found.")
            )
        return self._apply(
            request,
            job,
            DeliveryJob.Status.ASSIGNED,
            note=serializer.validated_data["note"],
            driver=driver,
        )

    @action(detail=True, methods=["post"])
    def transition(self, request, pk=None):
        job = self.get_object()
        serializer = TransitionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        return self._apply(
            request, job, data["to_status"], note=data["note"], reason=data["reason"]
        )

    @action(detail=True, methods=["patch"])
    def edit(self, request, pk=None):
        """Fix the facts of a job while it is Pending or Assigned."""
        job = self.get_object()
        serializer = JobCreateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        try:
            job = edit_job(job, request.user, **serializer.validated_data)
        except WorkflowError as error:
            return workflow_error_response(error)
        job = DeliveryJob.objects.select_related("driver__user").get(pk=job.pk)
        return Response(
            JobDetailSerializer(job, context={"request": request}).data
        )

    def _apply(self, request, job, to_status, **extra):
        try:
            job = change_status(job, to_status, request.user, **extra)
        except WorkflowError as error:
            return workflow_error_response(error)
        # Load it again so the answer includes the new timeline. We do not go
        # through get_queryset: after a driver rejects a job it is no longer
        # "theirs", but the change was allowed.
        job = DeliveryJob.objects.select_related("driver__user").get(pk=job.pk)
        return Response(
            JobDetailSerializer(job, context={"request": request}).data
        )


class DriverJobListView(CompanyScopedMixin, generics.ListAPIView):
    """The signed-in driver's own jobs."""

    queryset = DeliveryJob.objects.select_related("driver__user").order_by(
        "-created_at"
    )
    serializer_class = JobSerializer
    permission_classes = [IsDriver]
    filterset_fields = ("status",)

    def get_queryset(self):
        queryset = super().get_queryset()
        if getattr(self, "swagger_fake_view", False):
            return queryset
        return queryset.filter(driver__user=self.request.user)