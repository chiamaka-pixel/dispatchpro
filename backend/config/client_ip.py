"""Works out the visitor's address and makes it hard to fake.

Two ways to learn the address:
1. Our own website (on Vercel) sends the visitor's real address in X-Client-IP
   together with a shared secret in X-BFF-Secret. We use it only if the secret
   matches. With no secret set on this server, we never trust that header.
2. Otherwise we trust only the LAST entry of X-Forwarded-For, the one our host
   adds. A visitor can write anything at the start of that header, so the rest
   is thrown away.

The rate limits then count by the address we decide on here.
"""

import hmac
import ipaddress

from django.conf import settings


def _as_ip(text):
    try:
        return str(ipaddress.ip_address(text.strip()))
    except ValueError:
        return None


class ClientIpMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        meta = request.META
        forwarded = meta.pop("HTTP_X_FORWARDED_FOR", "")

        ip = None
        secret = getattr(settings, "BFF_SHARED_SECRET", "")
        sent = meta.get("HTTP_X_BFF_SECRET", "")
        if secret and sent and hmac.compare_digest(sent.encode(), secret.encode()):
            ip = _as_ip(meta.get("HTTP_X_CLIENT_IP", ""))
        if ip is None and forwarded:
            ip = _as_ip(forwarded.split(",")[-1])
        if ip is not None:
            meta["REMOTE_ADDR"] = ip
        return self.get_response(request)