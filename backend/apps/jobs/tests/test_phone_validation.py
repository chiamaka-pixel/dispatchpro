import pytest

from types import SimpleNamespace

from django.core.exceptions import ValidationError
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob
from apps.jobs.validators import normalize_ng_phone

pytestmark = pytest.mark.django_db

JOBS = "/api/v1/jobs/"

BODY = dict(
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
    driver_user = make_user("api-driver@example.com", "driver", company_a)
    other_driver_user = make_user("api-driver2@example.com", "driver", company_a)
    return SimpleNamespace(
        dispatcher=make_user("api-dispatcher@example.com", "dispatcher", company_a),
        driver_user=driver_user,
        other_driver_user=other_driver_user,
        driver=DriverProfile.objects.create(
            user=driver_user, company=company_a, availability="available"
        ),
        other_driver=DriverProfile.objects.create(
            user=other_driver_user, company=company_a, availability="available"
        ),
    )


def test_normalize_ng_phone_valid():
    assert normalize_ng_phone("08012345678") == "+2348012345678"
    assert normalize_ng_phone("0801 234 5678") == "+2348012345678"
    assert normalize_ng_phone("0801-234-5678") == "+2348012345678"
    assert normalize_ng_phone("2348012345678") == "+2348012345678"
    assert normalize_ng_phone("+2348012345678") == "+2348012345678"
    assert normalize_ng_phone("0701 234 5678") == "+2347012345678"


def test_normalize_ng_phone_invalid():
    with pytest.raises(ValidationError) as exc:
        normalize_ng_phone("12345")
    assert exc.value.message == "Enter a Nigerian phone number like 0801 234 5678"

    with pytest.raises(ValidationError) as exc:
        normalize_ng_phone("08012345")
    assert exc.value.message == "Enter a Nigerian phone number like 0801 234 5678"

    with pytest.raises(ValidationError) as exc:
        normalize_ng_phone("0601234567890")
    assert exc.value.message == "Enter a Nigerian phone number like 0801 234 5678"

    with pytest.raises(ValidationError) as exc:
        normalize_ng_phone("letters")
    assert exc.value.message == "Enter a Nigerian phone number like 0801 234 5678"

    with pytest.raises(ValidationError) as exc:
        normalize_ng_phone("")
    assert exc.value.message == "Enter a Nigerian phone number like 0801 234 5678"


def test_creating_job_bad_pickup_phone_returns_400(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        JOBS,
        {
            **BODY,
            "pickup_phone": "12345",
        },
        format="json",
    )
    assert response.status_code == 400
    assert "pickup_phone" in response.data["details"]


def test_good_job_saves_normalized_phone(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    body = {**BODY, "pickup_phone": "0801 234 5678", "dropoff_phone": "08087654321"}
    response = api_client.post(JOBS, body, format="json")
    assert response.status_code == 201
    job = DeliveryJob.objects.get(pk=response.data["id"])
    assert job.pickup_phone == "+2348012345678"

def test_normalize_ng_phone_refuses_other_scripts_and_extra_plus():
    arabic_digits = "\u0660\u0668\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668"
    for bad in ("+++2348012345678", arabic_digits):
        with pytest.raises(ValidationError):
            normalize_ng_phone(bad)


def test_creating_job_bad_dropoff_phone_returns_400(api_client, team):
    api_client.force_authenticate(team.dispatcher)
    response = api_client.post(
        JOBS, {**BODY, "dropoff_phone": "12345"}, format="json"
    )
    assert response.status_code == 400
    assert "dropoff_phone" in response.data["details"]