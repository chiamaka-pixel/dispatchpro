from decimal import Decimal

import pytest
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.invitations import create_invitation, find_valid_invitation
from apps.accounts.models import Invitation, User
from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob
from apps.jobs.services import create_job

pytestmark = pytest.mark.django_db

PASSWORD = "a-Strong-pass-123"
TEAM = "/api/v1/team/"


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


def make_user(company, email, role):
    return User.objects.create_user(
        email, PASSWORD, full_name=email.split("@")[0], role=role, company=company
    )


@pytest.fixture
def company():
    return Company.objects.create(
        name="Alpha Riders", slug="alpha-riders", phone="0803 111 2222"
    )


@pytest.fixture
def other_company():
    return Company.objects.create(
        name="Beta Riders", slug="beta-riders", phone="0803 333 4444"
    )


@pytest.fixture
def admin(company):
    return make_user(company, "boss@example.com", "admin")


@pytest.fixture
def dispatcher(company):
    return make_user(company, "dispatch@example.com", "dispatcher")


@pytest.fixture
def driver(company):
    user = make_user(company, "rider@example.com", "driver")
    DriverProfile.objects.create(user=user, company=company, availability="available")
    return user


@pytest.fixture
def as_admin(admin):
    client = APIClient()
    client.force_authenticate(admin)
    return client


def give_job(creator, driver_user, status):
    job = create_job(
        created_by=creator,
        pickup_address="12 Allen Avenue, Ikeja",
        pickup_contact_name="Ada",
        pickup_phone="+2348012345678",
        dropoff_address="5 Bode Thomas Street, Surulere",
        dropoff_contact_name="Bola",
        dropoff_phone="+2348087654321",
        package_description="Box",
        weight_kg=Decimal("2.50"),
    )
    profile = DriverProfile.objects.get(user=driver_user)
    DeliveryJob.objects.filter(pk=job.pk).update(status=status, driver=profile)
    return job


# ---------- list ----------


def test_admin_sees_only_own_company(as_admin, admin, dispatcher, other_company):
    make_user(other_company, "stranger@example.com", "dispatcher")
    res = as_admin.get(TEAM)
    assert res.status_code == 200
    emails = {person["email"] for person in res.data}
    assert emails == {admin.email, dispatcher.email}
    you = [p for p in res.data if p["is_you"]]
    assert [p["email"] for p in you] == [admin.email]
    assert all("is_active" in p for p in res.data)


def test_dispatcher_cannot_use_team_addresses(dispatcher, driver):
    client = APIClient()
    client.force_authenticate(dispatcher)
    assert client.get(TEAM).status_code == 403
    assert client.post(f"{TEAM}{driver.pk}/deactivate/").status_code == 403
    assert client.get(f"{TEAM}invitations/").status_code == 403


# ---------- deactivate / reactivate ----------


def test_admin_can_deactivate_and_reactivate(as_admin, dispatcher):
    res = as_admin.post(f"{TEAM}{dispatcher.pk}/deactivate/")
    assert res.status_code == 200
    assert res.data["is_active"] is False
    dispatcher.refresh_from_db()
    assert dispatcher.is_active is False

    res = as_admin.post(f"{TEAM}{dispatcher.pk}/reactivate/")
    assert res.status_code == 200
    dispatcher.refresh_from_db()
    assert dispatcher.is_active is True


def test_deactivated_person_cannot_sign_in_or_use_old_ticket(as_admin, dispatcher):
    login_url = "/api/v1/auth/login/"
    body = {"email": dispatcher.email, "password": PASSWORD}
    first = APIClient().post(login_url, body, format="json")
    assert first.status_code == 200
    access = first.data["access"]

    assert as_admin.post(f"{TEAM}{dispatcher.pk}/deactivate/").status_code == 200
    cache.clear()

    assert APIClient().post(login_url, body, format="json").status_code == 401
    old = APIClient()
    old.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    assert old.get("/api/v1/auth/me/").status_code == 401


def test_cannot_deactivate_yourself(as_admin, admin):
    res = as_admin.post(f"{TEAM}{admin.pk}/deactivate/")
    assert res.status_code == 409
    assert res.data["code"] == "cannot_deactivate_self"
    admin.refresh_from_db()
    assert admin.is_active is True


def test_cannot_deactivate_driver_with_job_in_progress(as_admin, admin, driver):
    give_job(admin, driver, "in_transit")
    res = as_admin.post(f"{TEAM}{driver.pk}/deactivate/")
    assert res.status_code == 409
    assert res.data["code"] == "driver_has_jobs"
    driver.refresh_from_db()
    assert driver.is_active is True


def test_can_deactivate_driver_whose_jobs_are_finished(as_admin, admin, driver):
    give_job(admin, driver, "delivered")
    res = as_admin.post(f"{TEAM}{driver.pk}/deactivate/")
    assert res.status_code == 200
    driver.refresh_from_db()
    assert driver.is_active is False


def test_other_company_person_is_not_found(as_admin, other_company):
    stranger = make_user(other_company, "stranger@example.com", "dispatcher")
    assert as_admin.post(f"{TEAM}{stranger.pk}/deactivate/").status_code == 404
    assert as_admin.post(f"{TEAM}{stranger.pk}/reactivate/").status_code == 404
    stranger.refresh_from_db()
    assert stranger.is_active is True


# ---------- invitations ----------


def test_pending_list_newest_per_email_and_no_accepted(as_admin, admin, company):
    create_invitation(company=company, email="new@example.com", role="driver", created_by=admin)
    newest, _ = create_invitation(
        company=company, email="new@example.com", role="driver", created_by=admin
    )
    done, _ = create_invitation(
        company=company, email="done@example.com", role="dispatcher", created_by=admin
    )
    Invitation.objects.filter(pk=done.pk).update(accepted_at=timezone.now())

    res = as_admin.get(f"{TEAM}invitations/")
    assert res.status_code == 200
    assert [item["email"] for item in res.data] == ["new@example.com"]
    assert res.data[0]["id"] == newest.id
    assert res.data[0]["expired"] is False
    assert "token" not in res.data[0]


def test_renew_makes_new_link_and_kills_old_one(as_admin, admin, company):
    invitation, old_token = create_invitation(
        company=company, email="new@example.com", role="driver", created_by=admin
    )
    res = as_admin.post(f"{TEAM}invitations/{invitation.pk}/renew/")
    assert res.status_code == 201
    new_token = res.data["token"]
    assert new_token != old_token
    assert find_valid_invitation(old_token) is None
    assert find_valid_invitation(new_token) is not None


def test_renew_other_company_invitation_is_not_found(as_admin, other_company):
    other_admin = make_user(other_company, "otheradmin@example.com", "admin")
    invitation, token = create_invitation(
        company=other_company,
        email="new@example.com",
        role="driver",
        created_by=other_admin,
    )
    res = as_admin.post(f"{TEAM}invitations/{invitation.pk}/renew/")
    assert res.status_code == 404
    assert find_valid_invitation(token) is not None


def test_renew_when_email_already_has_account(as_admin, admin, company):
    invitation, _ = create_invitation(
        company=company, email="late@example.com", role="driver", created_by=admin
    )
    make_user(company, "late@example.com", "driver")
    res = as_admin.post(f"{TEAM}invitations/{invitation.pk}/renew/")
    assert res.status_code == 409
    assert res.data["code"] == "cannot_invite"

# ---------- reset link ----------

NEW_PASSWORD = "a-Very-Strong-pass-456"
CONFIRM = "/api/v1/auth/password-reset/confirm/"


def test_admin_makes_a_reset_link_that_works_once(as_admin, driver):
    res = as_admin.post(f"{TEAM}{driver.pk}/reset-link/")
    assert res.status_code == 201
    assert res.data["valid_minutes"] == 60
    body = {
        "uid": res.data["uid"],
        "token": res.data["token"],
        "password": NEW_PASSWORD,
    }
    assert APIClient().post(CONFIRM, body, format="json").status_code == 200

    again = APIClient().post(CONFIRM, body, format="json")
    assert again.status_code == 400
    assert again.data["code"] == "invalid_reset_link"

    login = APIClient().post(
        "/api/v1/auth/login/",
        {"email": driver.email, "password": NEW_PASSWORD},
        format="json",
    )
    assert login.status_code == 200


def test_dispatcher_cannot_make_reset_links(dispatcher, driver):
    client = APIClient()
    client.force_authenticate(dispatcher)
    assert client.post(f"{TEAM}{driver.pk}/reset-link/").status_code == 403


def test_cannot_make_a_reset_link_for_yourself(as_admin, admin):
    res = as_admin.post(f"{TEAM}{admin.pk}/reset-link/")
    assert res.status_code == 409
    assert res.data["code"] == "cannot_reset_self"


def test_cannot_make_a_reset_link_for_another_admin(as_admin, company):
    other_admin = make_user(company, "admin2@example.com", "admin")
    res = as_admin.post(f"{TEAM}{other_admin.pk}/reset-link/")
    assert res.status_code == 409
    assert res.data["code"] == "cannot_reset_admin"


def test_cannot_make_a_reset_link_for_a_deactivated_person(as_admin, dispatcher):
    assert as_admin.post(f"{TEAM}{dispatcher.pk}/deactivate/").status_code == 200
    res = as_admin.post(f"{TEAM}{dispatcher.pk}/reset-link/")
    assert res.status_code == 409
    assert res.data["code"] == "person_inactive"


def test_reset_link_for_other_company_person_is_not_found(as_admin, other_company):
    stranger = make_user(other_company, "stranger2@example.com", "dispatcher")
    assert as_admin.post(f"{TEAM}{stranger.pk}/reset-link/").status_code == 404