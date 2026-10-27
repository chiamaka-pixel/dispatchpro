from django.contrib import admin

from .models import DeliveryJob, JobEvent


class ReadOnlyAdmin(admin.ModelAdmin):
    """Jobs and events are made and changed only by our own code."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(DeliveryJob)
class DeliveryJobAdmin(ReadOnlyAdmin):
    list_display = ("tracking_code", "company", "status", "driver", "created_at")
    list_filter = ("status", "company")
    search_fields = ("tracking_code", "pickup_contact_name", "dropoff_contact_name")
    list_select_related = ("company", "driver__user")


@admin.register(JobEvent)
class JobEventAdmin(ReadOnlyAdmin):
    list_display = ("job", "from_status", "to_status", "actor", "created_at")
    list_filter = ("to_status",)
    list_select_related = ("job", "actor")