import pytest
from django.db import IntegrityError, transaction

from apps.accounts.models import User

pytestmark = pytest.mark.django_db


def test_login_returns_tokens(api_client, make_user, company_a):
    make_user("amaka@example.com", "dispatcher", company_a, password="test-pass-12345")
    response = api_client.post(
        "/api/v1/auth/login/",
        {"email": "amaka@example.com", "password": "test-pass-12345"},
        format="json",
    )
    assert response.status_code == 200
    assert "access" in response.json()
    assert "refresh" in response.json()


def test_login_ignores_capitals_in_the_email(api_client, make_user, company_a):
    make_user("Amaka@Company.Com", "dispatcher", company_a, password="test-pass-12345")
    response = api_client.post(
        "/api/v1/auth/login/",
        {"email": "amaka@company.com", "password": "test-pass-12345"},
        format="json",
    )
    assert response.status_code == 200
    assert "access" in response.json()

    response = api_client.post(
        "/api/v1/auth/login/",
        {"email": "AMAKA@COMPANY.COM", "password": "test-pass-12345"},
        format="json",
    )
    assert response.status_code == 200
    assert "access" in response.json()


def test_login_with_wrong_password_is_refused(api_client, make_user, company_a):
    make_user("amaka@example.com", "dispatcher", company_a)
    response = api_client.post(
        "/api/v1/auth/login/",
        {"email": "amaka@example.com", "password": "wrong"},
        format="json",
    )
    assert response.status_code == 401
    assert set(response.json()) == {"code", "message", "details"}


def test_me_requires_login(api_client):
    response = api_client.get("/api/v1/auth/me/")
    assert response.status_code == 401


def test_me_returns_the_user_and_company(login, make_user, company_a):
    user = make_user("amaka@example.com", "dispatcher", company_a)
    response = login(user).get("/api/v1/auth/me/")
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "amaka@example.com"
    assert body["company"]["slug"] == "company-a"
    assert "password" not in body


def test_database_refuses_a_normal_user_without_a_company():
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            User.objects.create_user(
                email="nocompany@example.com",
                password="test-pass-12345",
                full_name="No Company",
                role="dispatcher",
                company=None,
            )


def test_api_schema_builds(api_client):
    response = api_client.get("/api/schema/")
    assert response.status_code == 200


def test_login_rate_limit(api_client, make_user, company_a):
    make_user("rateuser@example.com", "dispatcher", company_a, password="test-pass-12345")
    email = "rateuser@example.com"
    password = "test-pass-12345"

    # First 5 attempts should not be throttled
    for i in range(5):
        response = api_client.post(
            "/api/v1/auth/login/",
            {"email": email, "password": password},
            format="json",
        )
        # May be 200 or 401 depending on credentials, but should not be 429

    # 6th attempt should be refused with 429
    response = api_client.post(
        "/api/v1/auth/login/",
        {"email": email, "password": password},
        format="json",
    )
    assert response.status_code == 429
    assert set(response.json()) == {"code", "message", "details"}