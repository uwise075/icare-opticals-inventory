
from decimal import Decimal, InvalidOperation

from django.contrib.auth import authenticate
from django.db import transaction
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework import status, generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import PermissionDenied

from .models import Product, Customer, Bill, BillItem
from .serializers import (
    ProductSerializer,
    CustomerSerializer,
    BillSerializer,
)
from .permissions import IsAdminOrShopOwner


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")

        if not username or not password:
            return Response(
                {"error": "Username and password are required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        account = authenticate(
            request,
            username=username,
            password=password
        )

        if account is None:
            return Response(
                {"error": "Invalid username or password"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if account.groups.filter(name="Inventory Admin").exists():
            role = "admin"

        elif (
            account.groups.filter(name="Inventory Viewer").exists()
            and hasattr(account, "shop")
        ):
            role = "user"

        else:
            return Response(
                {"error": "Account has no valid shop role"},
                status=status.HTTP_403_FORBIDDEN
            )

        token, created = Token.objects.get_or_create(user=account)

        return Response({
            "token": token.key,
            "username": account.username,
            "role": role,
            "message": "Login successful"
        })


class ProductListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated, IsAdminOrShopOwner]

    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            return Product.objects.all().order_by("-id")

        return Product.objects.filter(
            shop__owner=user
        ).order_by("-id")

    def perform_create(self, serializer):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            raise PermissionDenied(
                "Admin must use a shop owner account to create shop products."
            )

        serializer.save(shop=user.shop)


class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated, IsAdminOrShopOwner]

    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            return Product.objects.all()

        return Product.objects.filter(shop__owner=user)


class CustomerListCreateView(generics.ListCreateAPIView):
    serializer_class = CustomerSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated, IsAdminOrShopOwner]

    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            return Customer.objects.all().order_by("-id")

        return Customer.objects.filter(
            shop__owner=user
        ).order_by("-id")

    def perform_create(self, serializer):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            raise PermissionDenied(
                "Use a shop owner account to add customers."
            )

        serializer.save(shop=user.shop)


class CustomerDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CustomerSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated, IsAdminOrShopOwner]

    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            return Customer.objects.all()

        return Customer.objects.filter(shop__owner=user)


# BILLING API

class BillListCreateView(APIView):
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated, IsAdminOrShopOwner]

    def get_shop(self, request):
        user = request.user

        if user.groups.filter(name="Inventory Admin").exists():
            raise PermissionDenied(
                "Use a shop owner account for billing."
            )

        if not hasattr(user, "shop"):
            raise PermissionDenied("Shop account not found.")

        return user.shop

    def get(self, request):
        shop = self.get_shop(request)

        bills = Bill.objects.filter(
            shop=shop
        ).order_by("-created_at")

        result = []

        for bill in bills:
            result.append({
                "id": bill.id,
                "bill_number": bill.bill_number,
                "customer_name": bill.customer_name,
                "customer_phone": bill.customer_phone,
                "subtotal": str(bill.subtotal),
                "discount": str(bill.discount),
                "grand_total": str(bill.grand_total),
                "created_at": bill.created_at,
            })

        return Response(result)

    @transaction.atomic
    def post(self, request):
        shop = self.get_shop(request)

        items = request.data.get("items")
        customer_id = request.data.get("customer_id")
        customer_name = request.data.get("customer_name", "")
        customer_phone = request.data.get("customer_phone", "")

        if not isinstance(items, list) or not items:
            return Response(
                {"error": "Add at least one product to the bill."},
                status=status.HTTP_400_BAD_REQUEST
            )

        customer = None

        if customer_id:
            try:
                customer = Customer.objects.get(
                    id=customer_id,
                    shop=shop
                )
            except (Customer.DoesNotExist, ValueError, TypeError):
                return Response(
                    {"error": "Customer not found in your shop."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            customer_name = customer.name
            customer_phone = customer.phone

        quantities = {}

        for item in items:
            try:
                product_id = int(item["product_id"])
                quantity = int(item["quantity"])

                if quantity <= 0:
                    raise ValueError

                quantities[product_id] = (
                    quantities.get(product_id, 0) + quantity
                )

            except (KeyError, ValueError, TypeError):
                return Response(
                    {"error": "Invalid product or quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        selected_products = {}

        for product_id, quantity in quantities.items():
            product = Product.objects.select_for_update().filter(
                id=product_id,
                shop=shop
            ).first()

            if product is None:
                return Response(
                    {"error": f"Product ID {product_id} not found."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if product.stock < quantity:
                return Response(
                    {
                        "error": (
                            f"Insufficient stock for {product.name}. "
                            f"Available stock: {product.stock}"
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            selected_products[product_id] = product

        subtotal = Decimal("0.00")
        calculated_items = []

        for product_id, quantity in quantities.items():
            product = selected_products[product_id]

            unit_price = product.price
            line_total = unit_price * quantity

            subtotal += line_total

            calculated_items.append({
                "product": product,
                "quantity": quantity,
                "unit_price": unit_price,
                "line_total": line_total,
            })

        try:
            discount = Decimal(str(request.data.get("discount", "0")))

            if not discount.is_finite() or discount < 0:
                raise ValueError

            if discount > subtotal:
                raise ValueError

        except (InvalidOperation, ValueError, TypeError):
            return Response(
                {"error": "Enter a valid discount amount."},
                status=status.HTTP_400_BAD_REQUEST
            )

        grand_total = subtotal - discount

        today = timezone.localdate()

        today_count = Bill.objects.filter(
            shop=shop,
            created_at__date=today
        ).count()

        bill_number = (
            f"IC-{today.strftime('%Y%m%d')}-{today_count + 1:04d}"
        )

        bill = Bill.objects.create(
            shop=shop,
            customer=customer,
            bill_number=bill_number,
            customer_name=customer_name,
            customer_phone=customer_phone,
            subtotal=subtotal,
            discount=discount,
            grand_total=grand_total,
        )

        saved_items = []

        for item in calculated_items:
            product = item["product"]
            quantity = item["quantity"]

            BillItem.objects.create(
                bill=bill,
                product=product,
                product_name=product.name,
                barcode=product.barcode,
                unit_price=item["unit_price"],
                quantity=quantity,
                line_total=item["line_total"],
            )

            product.stock -= quantity
            product.save(update_fields=["stock"])

            saved_items.append({
                "product_name": product.name,
                "barcode": product.barcode,
                "quantity": quantity,
                "unit_price": str(item["unit_price"]),
                "line_total": str(item["line_total"]),
            })

        return Response(
            {
                "message": "Bill created successfully.",
                "id": bill.id,
                "bill_number": bill.bill_number,
                "customer_name": bill.customer_name,
                "customer_phone": bill.customer_phone,
                "subtotal": str(bill.subtotal),
                "discount": str(bill.discount),
                "grand_total": str(bill.grand_total),
                "items": saved_items,
                "created_at": bill.created_at,
            },
            status=status.HTTP_201_CREATED
        )


# BILL DETAIL API - FOR PRINTING AND REPRINTING

class BillDetailView(generics.RetrieveAPIView):
    serializer_class = BillSerializer
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated, IsAdminOrShopOwner]

    def get_queryset(self):
        user = self.request.user

        if user.groups.filter(name="Inventory Admin").exists():
            return Bill.objects.none()

        return Bill.objects.filter(
            shop__owner=user
        ).prefetch_related("items")
