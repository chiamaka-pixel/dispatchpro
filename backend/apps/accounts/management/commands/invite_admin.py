from django.core.management.base import BaseCommand, CommandError

from apps.companies.models import Company

from apps.accounts.invitations import INVITE_DAYS, InvitationError, create_invitation
from apps.accounts.models import User


class Command(BaseCommand):
    help = "Create an invitation link for a company's first admin."

    def add_arguments(self, parser):
        parser.add_argument("--company-id", type=int)
        parser.add_argument("--email")

    def handle(self, *args, **options):
        company_id = options["company_id"]
        email = options["email"]
        if company_id is None or not email:
            lines = [f"  {c.pk}: {c}" for c in Company.objects.all()]
            raise CommandError(
                "Use: python manage.py invite_admin --company-id NUMBER --email NAME@EXAMPLE.COM\n"
                "Companies:\n" + ("\n".join(lines) or "  (none yet)")
            )
        company = Company.objects.filter(pk=company_id).first()
        if company is None:
            raise CommandError(f"There is no company with id {company_id}.")
        try:
            _, raw_token = create_invitation(
                company=company, email=email, role=User.Role.ADMIN
            )
        except InvitationError as error:
            raise CommandError(f"Cannot invite: {error}")
        self.stdout.write(f"Admin invitation for {email} at {company}.")
        self.stdout.write(f"Valid for {INVITE_DAYS} days, works once.")
        self.stdout.write(f"Link path: /accept-invite/{raw_token}")
        self.stdout.write(
            "Put your website address in front of it. It is shown only now and is not saved."
        )