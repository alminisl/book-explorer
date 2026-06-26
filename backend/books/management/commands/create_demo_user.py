from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()

DEMO_USERNAME = "demo"
DEMO_PASSWORD = "demo12345"


class Command(BaseCommand):
    help = "Create (or reset) a demo user for trying out the app."

    def handle(self, *args, **options):
        user, created = User.objects.get_or_create(
            username=DEMO_USERNAME,
            defaults={"email": "demo@example.com"},
        )
        user.set_password(DEMO_PASSWORD)
        user.save()
        verb = "Created" if created else "Reset password for"
        self.stdout.write(
            self.style.SUCCESS(
                f"{verb} demo user — username: {DEMO_USERNAME}  password: {DEMO_PASSWORD}"
            )
        )
