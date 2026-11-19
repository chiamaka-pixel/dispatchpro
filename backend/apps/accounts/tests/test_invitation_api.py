from io import StringIO

import pytest
from django.core.management import CommandError, call_command
from rest_framework.test import APIClient

from apps.accounts.invitations import find_valid_invitation
from apps.accounts.models import Invitation, User

pytestmark = pytest.mark.django_db

CREATE = "/api/v1/auth/invitations/"
LOOKUP = "/api/v1/auth/invitations/lookup/"
ACCEPT = "/api/v1/auth/invitations/accept/"
LOGIN = "/api/v1/auth/login/"
PASSWORD = "Quiet-River-2749-xyz"


@pytest.fixture
def admin(company_a, make_user):
    return make_user("api-inv-admin@example.com", "admin", company_a)


@pytest.fixture
def as_admin(admin):
    client = APIClient()
    client.force_authenticate(admin)
    return client


def make_invite(client, email="new.dispatcher@example.com", role="dispatcher"):
    response = client.post(CREATE, {"email": email, "role": role}, format="json")
    assert response.status_code == 201, response.content
    return response.json()["token"]


def test_admin_creates_an_invitation_in_their_own_company(as_admin, admin):
    response = as_admin.post(
        CREATE, {"email": "A.B@Example.com", "role": "driver"}, format="json"
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "a.b@example.com"
    assert body["role"] == "driver"
    invitation = Invitation.objects.get(email="a.b@example.com")
    assert invitation.company_id == admin.company_id
    assert invitation.created_by_id == admin.pk
    assert invitation.token_hash != body["token"]


def test_only_an_admin_may_invite(company_a, make_user):
    dispatcher = make_user("api-inv-disp@example.com", "dispatcher", company_a)
    client = APIClient()
    client.force_authenticate(dispatcher)
    body = {"email": "x@example.com", "role": "driver"}
    assert client.post(CREATE, body, format="json").status_code == 403
    assert APIClient().post(CREATE, body, format="json").status_code in (401, 403)


def test_admin_and_customer_roles_cannot_be_invited_online(as_admin):
    for role in ("admin", "customer", "superuser"):
        response = as_admin.post(
            CREATE, {"email": "r@example.com", "role": role}, format="json"
        )
        assert response.status_code == 400


def test_existing_email_is_refused_with_a_generic_message(as_admin, admin):
    response = as_admin.post(
        CREATE, {"email": admin.email, "role": "driver"}, format="json"
    )
    assert response.status_code == 400
    assert response.json()["code"] == "cannot_invite"


def test_lookup_shows_who_the_link_is_for(as_admin, company_a):
    token = make_invite(as_admin)
    response = APIClient().post(LOOKUP, {"token": token}, format="json")
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "new.dispatcher@example.com"
    assert body["role"] == "dispatcher"
    assert body["company_name"] == company_a.name


def test_lookup_of_a_wrong_link_gives_one_generic_answer():
    response = APIClient().post(LOOKUP, {"token": "nonsense"}, format="json")
    assert response.status_code == 400
    assert response.json()["code"] == "invalid_invitation"


def test_accepting_creates_an_account_that_can_log_in(as_admin, admin):
    token = make_invite(as_admin)
    response = APIClient().post(
        ACCEPT,
        {
            "token": token,
            "full_name": "Ada Dispatcher",
            "phone": "0801 234 5678",
            "password": PASSWORD,
        },
        format="json",
    )
    assert response.status_code == 201
    assert "access" not in response.json()
    user = User.objects.get(email="new.dispatcher@example.com")
    assert user.company_id == admin.company_id
    assert user.phone == "+2348012345678"

    login = APIClient().post(
        LOGIN,
        {"email": "new.dispatcher@example.com", "password": PASSWORD},
        format="json",
    )
    assert login.status_code == 200
    assert "access" in login.json()


def test_a_link_cannot_be_accepted_twice(as_admin):
    token = make_invite(as_admin)
    body = {"token": token, "full_name": "Ada", "password": PASSWORD}
    assert APIClient().post(ACCEPT, body, format="json").status_code == 201
    second = APIClient().post(ACCEPT, body, format="json")
    assert second.status_code == 400
    assert second.json()["code"] == "invalid_invitation"


def test_a_weak_password_is_refused_and_the_link_still_works(as_admin):
    token = make_invite(as_admin)
    weak = APIClient().post(
        ACCEPT,
        {"token": token, "full_name": "Ada", "password": "12345678"},
        format="json",
    )
    assert weak.status_code == 400
    assert weak.json()["code"] == "weak_password"
    assert find_valid_invitation(token) is not None


def test_a_bad_phone_number_is_refused(as_admin):
    token = make_invite(as_admin)
    response = APIClient().post(
        ACCEPT,
        {"token": token, "full_name": "Ada", "phone": "123", "password": PASSWORD},
        format="json",
    )
    assert response.status_code == 400
    assert find_valid_invitation(token) is not None


def test_public_doors_are_limited_to_20_tries_a_minute():
    client = APIClient()
    for _ in range(20):
        assert client.post(LOOKUP, {"token": "x"}, format="json").status_code == 400
    assert client.post(LOOKUP, {"token": "x"}, format="json").status_code == 429


def test_invite_admin_command_makes_a_working_admin_link(company_a):
    out = StringIO()
    call_command(
        "invite_admin",
        company_id=company_a.pk,
        email="boss@example.com",
        stdout=out,
    )
    line = next(l for l in out.getvalue().splitlines() if "Link path:" in l)
    token = line.split("/accept-invite/")[1].strip()
    invitation = find_valid_invitation(token)
    assert invitation.role == "admin"
    assert invitation.company_id == company_a.pk
    assert invitation.created_by_id is None


def test_invite_admin_command_refuses_an_unknown_company():
    with pytest.raises(CommandError):
        call_command("invite_admin", company_id=999999, email="boss@example.com")