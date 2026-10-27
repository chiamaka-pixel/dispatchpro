from django.contrib import admin

from apps.accounts.models import User

from .models import DriverProfile


@admin.register(DriverProfile)
class DriverProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "company", "license_number", "availability")
    list_filter = ("company", "availability")
    search_fields = ("user__full_name", "user__email", "license_number")
    list_select_related = ("user", "company")

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        # Only users with the driver role can have a driver profile.
        if db_field.name == "user":
            kwargs["queryset"] = User.objects.filter(role=User.Role.DRIVER)
        return super().formfield_for_foreignkey(db_field, request, **kwargs)