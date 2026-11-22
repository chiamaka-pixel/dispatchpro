from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from .models import User
from .sessions import end_all_sessions


@receiver(pre_save, sender=User)
def remember_old_values(sender, instance, **kwargs):
    """Before saving, remember the old password and active state."""
    instance._old_password = None
    instance._was_active = None
    if instance.pk:
        old = (
            sender.objects.filter(pk=instance.pk)
            .values("password", "is_active")
            .first()
        )
        if old:
            instance._old_password = old["password"]
            instance._was_active = old["is_active"]


@receiver(post_save, sender=User)
def end_old_logins(sender, instance, created, **kwargs):
    """After saving: if the password changed, or the user was switched off,
    cancel all of their long login tickets."""
    if created:
        return
    old_password = getattr(instance, "_old_password", None)
    password_changed = old_password is not None and old_password != instance.password
    was_switched_off = (
        getattr(instance, "_was_active", None) is True
        and instance.is_active is False
    )
    if password_changed or was_switched_off:
        end_all_sessions(instance)