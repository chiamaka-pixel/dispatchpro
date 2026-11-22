def end_all_sessions(user):
    """Cancel every long login ticket (refresh token) this user has.

    Like cancelling every hotel key card of one guest. Short tickets
    (30 minutes) cannot be cancelled, but they can no longer be renewed.
    """
    # Imported here so Django has finished loading its apps first.
    from rest_framework_simplejwt.token_blacklist.models import (
        BlacklistedToken,
        OutstandingToken,
    )

    open_tokens = OutstandingToken.objects.filter(
        user=user, blacklistedtoken__isnull=True
    )
    BlacklistedToken.objects.bulk_create(
        [BlacklistedToken(token=token) for token in open_tokens],
        ignore_conflicts=True,
    )