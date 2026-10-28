from getpass import getpass

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.accounts.models import User
from apps.companies.models import Company
from apps.fleet.models import DriverProfile
from apps.jobs.models import DeliveryJob
from apps.jobs.services import change_status, create_job

DEMO_PREFIX = "[Demo] "


def demo_fields(description: str, weight: str) -> dict:
    return dict(
        pickup_address="12 Allen Avenue, Ikeja",
        pickup_contact_name="Ada",
        pickup_phone="08012345678",
        dropoff_address="5 Bode Thomas Street, Surulere",
        dropoff_contact_name="Bola",
        dropoff_phone="08087654321",
        package_description=DEMO_PREFIX + description,
        weight_kg=weight,
    )


class Command(BaseCommand):
    help = "Adds a demo driver and three demo jobs to one company. Adds only, never deletes."

    def add_arguments(self, parser):
        parser.add_argument("--company-slug", required=True)
        parser.add_argument("--driver-email", required=True)

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Demo data can only be made when DEBUG is on.")

        slug = options["company_slug"]
        company = Company.objects.filter(slug=slug).first()
        if company is None:
            known = ", ".join(Company.objects.values_list("slug", flat=True))
            raise CommandError(f"No company with slug '{slug}'. Known slugs: {known}")

        dispatcher = (
            User.objects.filter(
                company=company,
                role__in=[User.Role.DISPATCHER, User.Role.ADMIN],
                is_active=True,
            )
            .order_by("role")
            .first()
        )
        if dispatcher is None:
            raise CommandError("This company has no admin or dispatcher yet.")

        if DeliveryJob.objects.filter(
            company=company, package_description__startswith=DEMO_PREFIX
        ).exists():
            self.stdout.write("Demo jobs already exist for this company. Nothing added.")
            return

        email = options["driver_email"].strip().lower()
        driver_user = User.objects.filter(email__iexact=email).first()
        if driver_user is None:
            password = getpass("Type a password for the demo driver (it will not show): ")
            if password != getpass("Type it again: "):
                raise CommandError("The two passwords are different. Nothing was added.")
            if len(password) < 8:
                raise CommandError("Use at least 8 characters. Nothing was added.")
            driver_user = User.objects.create_user(
                email=email,
                password=password,
                full_name="Demo Driver",
                role=User.Role.DRIVER,
                company=company,
            )
            self.stdout.write(f"Created driver account {email}.")
        elif driver_user.role != User.Role.DRIVER or driver_user.company_id != company.id:
            raise CommandError("That email already belongs to someone who is not a driver here.")

        driver, _ = DriverProfile.objects.get_or_create(
            user=driver_user,
            defaults={"company": company, "availability": "available"},
        )

        # Job 1: waiting for a driver.
        waiting = create_job(created_by=dispatcher, **demo_fields("Waiting for a driver", "1.20"))

        # Job 2: given to the driver, not yet accepted.
        given = create_job(created_by=dispatcher, **demo_fields("Given to the driver", "3.00"))
        change_status(given, "assigned", dispatcher, driver=driver)

        # Job 3: on the road.
        moving = create_job(created_by=dispatcher, **demo_fields("On the road", "5.75"))
        moving = change_status(moving, "assigned", dispatcher, driver=driver)
        for status in ("accepted", "picked_up", "in_transit"):
            moving = change_status(moving, status, driver_user)

        self.stdout.write(self.style.SUCCESS("Done. Demo jobs:"))
        for job in (waiting, given, moving):
            job.refresh_from_db()
            self.stdout.write(f"  {job.tracking_code}  {job.status}")