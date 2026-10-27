import pytest
from apps.accounts.models import User

pytestmark = pytest.mark.django_db


def test_admin_sees_only_users_of_their_own_company(
    login, make_user, company_a, company_b
):
    admin_a = make_user("admin-a@example.com", "admin", company_a)
    make_user("dispatcher-a@example.com", "dispatcher", company_a)
    make_user("admin-b@example.com", "admin", company_b)
    make_user("dispatcher-b@example.com", "dispatcher", company_b)

    response = login(admin_a).get("/api/v1/users/")

    assert response.status_code == 200
    emails = {row["email"] for row in response.json()["results"]}
    assert emails == {"admin-a@example.com", "dispatcher-a@example.com"}


def test_admin_cannot_read_a_user_of_another_company(
    login, make_user, company_a, company_b
):
    admin_a = make_user("admin-a@example.com", "admin", company_a)
    user_b = make_user("dispatcher-b@example.com", "dispatcher", company_b)

    response = login(admin_a).get(f"/api/v1/users/{user_b.id}/")

    assert response.status_code == 404


@pytest.mark.parametrize("role", ["dispatcher", "driver", "customer"])
def test_only_admins_may_list_users(login, make_user, company_a, role):
    user = make_user(f"{role}@example.com", role, company_a)
    response = login(user).get("/api/v1/users/")
    assert response.status_code == 403
    assert response.json()["code"] == "permission_denied"


def test_anonymous_visitor_is_refused(api_client):
    response = api_client.get("/api/v1/users/")
    assert response.status_code == 401


def test_platform_superuser_has_no_api_access(login, django_user_model):
    superuser = django_user_model.objects.create_superuser(
        email="owner@example.com", password="test-pass-12345", full_name="Owner"
    )
    response = login(superuser).get("/api/v1/users/")
    assert response.status_code == 403


def test_users_of_a_deactivated_company_are_refused(login, make_user, company_a):
    admin_a = make_user("admin-a@example.com", "admin", company_a)
    company_a.is_active = False
    company_a.save()
    response = login(admin_a).get("/api/v1/users/")
    assert response.status_code == 403


def test_user_email_saved_in_lowercase(db, company_a):
    user = User.objects.create_user(
        email="UPPERCASE@Example.COM",
        password="test-pass-12345",
        full_name="Test User",
        role="dispatcher",
        company=company_a,
    )
    assert user.email == user.email.lower()