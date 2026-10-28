from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework import viewsets
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import IsAuthenticated

from apps.companies.tenancy import CompanyScopedMixin

from .models import User
from .permissions import IsAdmin
from .serializers import UserSerializer
from .throttling import LoginEmailThrottle, LoginIpThrottle

class MeView(RetrieveAPIView):
    """Returns the signed-in user and their company."""

    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class LoginView(TokenObtainPairView):
    """Login endpoint. Limited per email (5 a minute) and loosely per address."""

    throttle_classes = [LoginEmailThrottle, LoginIpThrottle]


class UserViewSet(CompanyScopedMixin, viewsets.ReadOnlyModelViewSet):
    """Staff of the admin's own company. Read-only for now."""

    queryset = User.objects.select_related("company").order_by("full_name")
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]
    filterset_fields = ("role", "is_active")