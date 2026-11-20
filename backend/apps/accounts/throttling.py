import hashlib

from rest_framework.throttling import SimpleRateThrottle


class LoginEmailThrottle(SimpleRateThrottle):
    """Counts login tries per email, so one person cannot lock out everyone."""

    scope = "login"

    def get_cache_key(self, request, view):
        email = ""
        if isinstance(request.data, dict):
            email = str(request.data.get("email", "")).strip().lower()
        # No email sent: fall back to the visitor address.
        who = email or self.get_ident(request)
        # Hash it: no email address is stored in the cache.
        digest = hashlib.sha256(who.encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": digest}


class LoginIpThrottle(SimpleRateThrottle):
    """A loose limit per address, only to stop floods."""

    scope = "login_ip"

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class InviteCreateThrottle(SimpleRateThrottle):
    """An admin may create 30 invitations an hour."""

    scope = "invite_create"
    rate = "30/hour"

    def get_cache_key(self, request, view):
        user = getattr(request, "user", None)
        if user is None or not user.is_authenticated:
            return None
        return self.cache_format % {"scope": self.scope, "ident": user.pk}


class InvitePublicThrottle(SimpleRateThrottle):
    """The public look-up and accept doors: 20 a minute per address."""

    scope = "invite_public"
    rate = "20/minute"

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class PasswordResetEmailThrottle(SimpleRateThrottle):
    """5 reset requests an hour per email, so nobody can flood one inbox."""

    scope = "pw_reset_email"
    rate = "5/hour"

    def get_cache_key(self, request, view):
        email = ""
        if isinstance(request.data, dict):
            email = str(request.data.get("email", "")).strip().lower()
        who = email or self.get_ident(request)
        digest = hashlib.sha256(who.encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": digest}


class PasswordResetIpThrottle(SimpleRateThrottle):
    """A loose limit per address on reset requests."""

    scope = "pw_reset_ip"
    rate = "20/hour"

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class PasswordResetConfirmThrottle(SimpleRateThrottle):
    """Limits guesses at a reset link: 20 a minute per address."""

    scope = "pw_reset_confirm"
    rate = "20/minute"

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }


class PasswordResetLinkThrottle(SimpleRateThrottle):
    """5 tries an hour for one reset link.

    Counted by the link itself, not by account, so a stranger cannot lock
    someone out by typing nonsense. A new link starts a new count.
    """

    scope = "pw_reset_link"
    rate = "5/hour"

    def get_cache_key(self, request, view):
        uid = token = ""
        if isinstance(request.data, dict):
            uid = str(request.data.get("uid", "")).strip()
            token = str(request.data.get("token", "")).strip()
        who = f"{uid}/{token}" if (uid and token) else self.get_ident(request)
        digest = hashlib.sha256(who.encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": digest}
