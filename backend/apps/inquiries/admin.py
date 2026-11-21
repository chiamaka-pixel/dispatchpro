from django.contrib import admin

from .models import ContactMessage


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "company", "contact", "is_handled", "created_at")
    list_filter = ("is_handled",)
    search_fields = ("name", "company", "contact", "message")
    readonly_fields = ("name", "company", "contact", "message", "ip_address", "created_at")