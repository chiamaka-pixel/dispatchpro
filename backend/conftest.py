import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.companies.models import Company


@pytest.fixture
def company_a(db):
    return Company.objects.create(name="Company A", slug="company-a")


@pytest.fixture
def company_b(db):
    return Company.objects.create(name="Company B", slug="company-b")


@pytest.fixture
def make_user(db):
    def _make(email, role, company, password="test-pass-12345"):
        return User.objects.create_user(
            email=email,
            password=password,
            full_name=email.split("@")[0],
            role=role,
            company=company,
        )

    return _make


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def login(api_client):
    """Returns an API client that is signed in as the given user."""

    def _login(user):
        api_client.force_authenticate(user=user)
        return api_client

    return _login


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    # The login counters live in memory. Without this, one test's tries
    # count against the next test.
    from django.core.cache import cache

    cache.clear()