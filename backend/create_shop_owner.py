import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.contrib.auth.models import User, Group
from inventory.models import Shop

username = os.environ.get("BOOTSTRAP_SHOP_OWNER_USERNAME")
password = os.environ.get("BOOTSTRAP_SHOP_OWNER_PASSWORD")
shop_name = os.environ.get("BOOTSTRAP_SHOP_NAME", "I Care Opticals")

if not username or not password:
    print("Shop owner setup skipped.")
else:
    user, created = User.objects.get_or_create(
        username=username
    )

    if created:
        user.set_password(password)
        user.save()
    elif not user.check_password(password):
        raise Exception("Username already exists with a different password.")

    group, _ = Group.objects.get_or_create(
        name="Inventory Viewer"
    )

    user.groups.add(group)

    Shop.objects.get_or_create(
        owner=user,
        defaults={"name": shop_name}
    )

    print("Shop owner setup completed successfully!")