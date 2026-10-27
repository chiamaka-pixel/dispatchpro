import pytest
from django.core.exceptions import ValidationError

from apps.companies.models import Company
from apps.fleet.models import DriverProfile

pytestmark = pytest.mark.django_db


def test_driver_profile_for_a_driver_of_the_same_company(make_user, company_a):
    driver = make_user("driver@example.com", "driver", company_a)
    profile = DriverProfile.objects.create(user=driver, company=company_a)
    assert profile.availability == DriverProfile.Availability.OFF_DUTY


def test_driver_profile_refuses_a_user_who_is_not_a_driver(make_user, company_a):
    dispatcher = make_user("dispatcher@example.com", "dispatcher", company_a)
    with pytest.raises(ValidationError):
        DriverProfile.objects.create(user=dispatcher, company=company_a)


def test_driver_profile_refuses_a_driver_of_another_company(make_user, company_a):
    other = Company.objects.create(name="Other Logistics", slug="other-logistics")
    driver = make_user("driver@example.com", "driver", other)
    with pytest.raises(ValidationError):
        DriverProfile.objects.create(user=driver, company=company_a)