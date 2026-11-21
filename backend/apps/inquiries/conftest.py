import pytest


@pytest.fixture(autouse=True)
def no_real_email(settings):
    """Tests must never send real email, even if a key exists on this laptop."""
    settings.RESEND_API_KEY = ""
    settings.CONTACT_NOTIFY_EMAIL = ""