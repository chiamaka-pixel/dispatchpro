import pytest

LOGIN = "/api/v1/auth/login/"

pytestmark = pytest.mark.django_db


def try_login(api_client, email):
    return api_client.post(
        LOGIN, {"email": email, "password": "wrong-password"}, format="json"
    )


def test_the_sixth_try_for_one_email_is_blocked(api_client, make_user, company_a):
    make_user("limit@example.com", "dispatcher", company_a)
    for _ in range(5):
        assert try_login(api_client, "limit@example.com").status_code == 401
    assert try_login(api_client, "limit@example.com").status_code == 429


def test_one_email_blocked_does_not_block_another(api_client, make_user, company_a):
    make_user("first@example.com", "dispatcher", company_a)
    make_user("second@example.com", "dispatcher", company_a)
    for _ in range(6):
        try_login(api_client, "first@example.com")
    assert try_login(api_client, "second@example.com").status_code == 401


def test_capital_letters_do_not_dodge_the_limit(api_client, make_user, company_a):
    make_user("case@example.com", "dispatcher", company_a)
    for _ in range(5):
        try_login(api_client, "Case@Example.com")
    assert try_login(api_client, "case@example.com").status_code == 429