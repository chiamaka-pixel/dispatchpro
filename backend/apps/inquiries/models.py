from django.db import models


class ContactMessage(models.Model):
    """A message sent from the public homepage contact form."""

    name = models.CharField(max_length=100)
    company = models.CharField(max_length=150)
    contact = models.CharField(max_length=150)
    message = models.TextField(max_length=2000)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    is_handled = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.company})"