"""Makes the visitor's address hard to fake.

Our host adds the real address of whoever connects to the END of the
X-Forwarded-For header. A visitor can write anything at the START of that
header, so we trust only the last entry and throw the rest away. The rate
limits then count by that address.
"""

import ipaddress


class ClientIpMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        forwarded = request.META.pop("HTTP_X_FORWARDED_FOR", "")
        if forwarded:
            candidate = forwarded.split(",")[-1].strip()
            try:
                request.META["REMOTE_ADDR"] = str(ipaddress.ip_address(candidate))
            except ValueError:
                pass  # not an address: keep the connection's own address
        return self.get_response(request)