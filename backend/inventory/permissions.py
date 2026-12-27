
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminOrShopOwner(BasePermission):

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        is_admin = request.user.groups.filter(
            name="Inventory Admin"
        ).exists()

        is_shop_owner = request.user.groups.filter(
            name="Inventory Viewer"
        ).exists() and hasattr(request.user, "shop")

        if request.method in SAFE_METHODS:
            return is_admin or is_shop_owner

        return is_admin or is_shop_owner
