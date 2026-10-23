from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Turns every API error into {code, message, details}."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict) and "detail" in data:
        message = str(data["detail"])
        details = {}
    else:
        message = "The request could not be processed."
        details = data if isinstance(data, dict) else {"non_field_errors": data}

    response.data = {
        "code": str(getattr(exc, "default_code", "error")),
        "message": message,
        "details": details,
    }
    return response