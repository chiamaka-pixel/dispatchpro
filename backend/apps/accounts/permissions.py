from rest_framework.permissions import BasePermission

from .models import User


class HasRole(BasePermission):
    """Allows only signed-in users of an active company with an allowed role.

    The platform superuser has no company, so the API is closed to them on
    purpose. They use the Django admin instead.
    """

    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view) -> bool:
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if user.company_id is None or not user.company.is_active:
            return False
        return user.role in self.allowed_roles


class IsAdmin(HasRole):
    allowed_roles = (User.Role.ADMIN,)


class IsAdminOrDispatcher(HasRole):
    allowed_roles = (User.Role.ADMIN, User.Role.DISPATCHER)


class IsDriver(HasRole):
    allowed_roles = (User.Role.DRIVER,)