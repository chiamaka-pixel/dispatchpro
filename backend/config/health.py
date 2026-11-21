from django.http import JsonResponse


def health(request):
    """Public 'I am awake' answer. Shows nothing private, touches no database."""
    return JsonResponse({"status": "ok"})