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