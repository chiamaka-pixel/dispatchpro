import pytest


@pytest.fixture(autouse=True)
def fast_password_hasher(settings):
    # Real password hashing is slow on purpose. These tests do not need that,
    # and there are many of them.
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]