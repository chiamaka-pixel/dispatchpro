import re

import pytest
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db

REQUEST = "/api/v1/auth/password-reset/"
CONFIRM = "/api/v1/auth/password-reset/confirm/"
LOGIN = "/api/v1/auth/login/"
OLD = "Old-Harbour-8812-abc"
NEW = "Quiet-River-2749-xyz"


@pytest.fixture
def person(company_a, make_user):
    user = make_user("forgetful@example.com", "dispatcher", company_a)
    user.set_password(OLD)
    user.save()
    return user


def ask(email="forgetful@example.com"):
    return APIClient().post(REQUEST, {"email": email}, format="json")


def link_parts(mailbox):
    match = re.search(r"/reset-password/([^/\s]+)/([^/\s]+)", mailbox[-1].body)
    return match.group(1), match.group(2)


def confirm(uid, token, password=NEW):
    return APIClient().post(
        CONFIRM, {"uid": uid, "token": token, "password": password}, format="json"
    )


def can_log_in(password):
    response = APIClient().post(
        LOGIN, {"email": "forgetful@example.com", "password": password}, format="json"
    )
    return response.status_code == 200


def test_known_email_gets_one_email_with_a_link(person, mailoutbox):
    response = ask()
    assert response.status_code == 200
    assert len(mailoutbox) == 1
    assert mailoutbox[0].to == ["forgetful@example.com"]
    assert "/reset-password/" in mailoutbox[0].body


def test_unknown_email_gets_the_same_answer_and_no_email(person, mailoutbox):
    known = ask()
    unknown = ask("nobody@example.com")
    assert unknown.status_code == known.status_code == 200
    assert unknown.json() == known.json()
    assert len(mailoutbox) == 1  # only the known one


def test_switched_off_user_or_company_gets_no_email(person, company_a, mailoutbox):
    person.is_active = False
    person.save()
    assert ask().status_code == 200
    person.is_active = True
    person.save()
    company_a.is_active = False
    company_a.save()
    assert ask().status_code == 200
    assert len(mailoutbox) == 0


def test_full_flow_sets_the_new_password(person, mailoutbox):
    ask()
    uid, token = link_parts(mailoutbox)
    assert confirm(uid, token).status_code == 200
    assert can_log_in(NEW)
    assert not can_log_in(OLD)


def test_a_link_works_only_once(person, mailoutbox):
    ask()
    uid, token = link_parts(mailoutbox)
    assert confirm(uid, token).status_code == 200
    again = confirm(uid, token, "Another-Strong-4471-pw")
    assert again.status_code == 400
    assert again.json()["code"] == "invalid_reset_link"


def test_a_weak_password_is_refused_and_the_link_still_works(person, mailoutbox):
    ask()
    uid, token = link_parts(mailoutbox)
    weak = confirm(uid, token, "12345678")
    assert weak.status_code == 400
    assert weak.json()["code"] == "weak_password"
    assert confirm(uid, token).status_code == 200


def test_wrong_links_get_one_generic_answer(person, mailoutbox):
    ask()
    uid, token = link_parts(mailoutbox)
    for bad_uid, bad_token in (("!!!", token), (uid, "wrong-token"), ("MTIzNDU2", token)):
        response = confirm(bad_uid, bad_token)
        assert response.status_code == 400
        assert response.json()["code"] == "invalid_reset_link"


def test_an_expired_link_is_refused(person, mailoutbox, settings):
    ask()
    uid, token = link_parts(mailoutbox)
    settings.PASSWORD_RESET_TIMEOUT = -1
    assert confirm(uid, token).status_code == 400


def test_links_are_set_to_expire_in_one_hour(settings):
    assert settings.PASSWORD_RESET_TIMEOUT == 3600


def test_only_five_requests_an_hour_for_one_email(person, mailoutbox):
    for _ in range(5):
        assert ask().status_code == 200
    assert ask().status_code == 429
    assert len(mailoutbox) == 5


def test_one_link_allows_only_five_tries_an_hour(person, mailoutbox):
    ask()
    uid, token = link_parts(mailoutbox)
    for _ in range(5):
        assert confirm(uid, token, "12345678").status_code == 400
    assert confirm(uid, token, NEW).status_code == 429
    assert not can_log_in(NEW)


def test_dev_mode_prints_the_whole_link_on_one_line(
    person, mailoutbox, settings, capsys
):
    settings.DEBUG = True
    ask()
    lines = capsys.readouterr().out.splitlines()
    printed = [line for line in lines if line.startswith("[DEV ONLY] Reset link: ")]
    assert len(printed) == 1
    uid, token = link_parts(mailoutbox)
    assert printed[0].endswith(f"/reset-password/{uid}/{token}")


def test_nothing_is_printed_when_debug_is_off(person, settings, capsys):
    settings.DEBUG = False
    ask()
    assert "[DEV ONLY]" not in capsys.readouterr().out
