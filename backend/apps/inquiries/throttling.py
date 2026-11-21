from rest_framework.throttling import SimpleRateThrottle


class ContactIpThrottle(SimpleRateThrottle):
    scope = "contact_ip"
    rate = "10/hour"

    def get_cache_key(self, request, view):
        return self.cache_format % {
            "scope": self.scope,
            "ident": self.get_ident(request),
        }