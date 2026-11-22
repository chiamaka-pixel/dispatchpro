from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken


class LogoutView(APIView):
    """Cancels the long login ticket that is sent to it.

    It always answers "ok", so nobody can use it to test if a ticket is real.
    Whoever holds the ticket may cancel it, so no login is needed.
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        raw = request.data.get("refresh") if hasattr(request.data, "get") else None
        if isinstance(raw, str) and raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass
        return Response({"ok": True})