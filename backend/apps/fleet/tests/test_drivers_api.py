from types import SimpleNamespace

import pytest

from apps.accounts.models import User
from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.services import change_status, create_job

pytestmark = pytest.mark.django_db

URL = "/api/v1/drivers/"

JOB = dict(
    pickup_address="12 Allen Avenue, Ikeja",
    pickup_contact_name="Ada",
    pickup_phone="08012345678",
    dropoff_address="5 Bode Thomas Street, Surulere",
    dropoff_contact_name="Bola",
    dropoff_phone="08087654321",
    package_description="Box of shoes",
    weight_kg="2.50",
)


@pytest.fixture
def team(company_a, make_user):
    dispatcher = make_user("fl-dispatcher@example.com", "dispatcher", company_a)
    driver_user = make_user("fl-driver@example.com", "driver", company_a)
    return SimpleNamespace(
        dispatcher=dispatcher,
        driver_user=driver_user,
        driver=DriverProfile.objects.create(
            user=driver_user, company=company_a, availability="available"
        ),
    )


def test_you_must_sign_in(api_client):
    assert api_client.get(URL).status_code == 401


def test_a_driver_cannot_list_drivers(api_client, team):
    api_client.force_authenticate(team.driver_user)
    assert api_client.get(URL).status_code == 403


def test_a_dispatcher_sees_only_their_own_drivers(api_client, team, make_user):
    other = Company.objects.create(name="Other Co", slug="other-co")
    stranger_user = make_user("fl-stranger@example.com", "driver", other)
    DriverProfile.objects.create(user=stranger_user, company=other)

    api_client.force_authenticate(team.dispatcher)
    response = api_client.get(URL)
    assert response.status_code == 200
    assert [row["id"] for row in response.data["results"]] == [team.driver.pk]


def test_active_jobs_are_counted(api_client, team):
    job = create_job(created_by=team.dispatcher, **JOB)
    change_status(job, "assigned", team.dispatcher, driver=team.driver)
    api_client.force_authenticate(team.dispatcher)
    row = api_client.get(URL).data["results"][0]
    assert row["active_jobs"] == 1


def test_a_deactivated_driver_is_hidden(api_client, team):
    User.objects.filter(pk=team.driver_user.pk).update(is_active=False)
    api_client.force_authenticate(team.dispatcher)
    assert api_client.get(URL).data["results"] == []


def test_filter_by_availability(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    assert len(api_client.get(URL, {"availability": "available"}).data["results"]) == 1
    assert api_client.get(URL, {"availability": "off_duty"}).data["results"] == []