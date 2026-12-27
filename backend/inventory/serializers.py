
from rest_framework import serializers
from .models import Product, Customer, Bill, BillItem


class ProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = Product

        fields = [
            "id",
            "shop",
            "name",
            "brand",
            "category",
            "barcode",
            "price",
            "stock",
            "min_stock",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "shop",
            "created_at",
            "updated_at",
        ]


class CustomerSerializer(serializers.ModelSerializer):

    class Meta:
        model = Customer

        fields = [
            "id",
            "name",
            "phone",
            "address",
            "email",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


class BillItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = BillItem

        fields = [
            "id",
            "product",
            "product_name",
            "barcode",
            "unit_price",
            "quantity",
            "line_total",
        ]


class BillSerializer(serializers.ModelSerializer):

    items = BillItemSerializer(many=True, read_only=True)

    class Meta:
        model = Bill

        fields = [
            "id",
            "shop",
            "customer",
            "bill_number",
            "customer_name",
            "customer_phone",
            "subtotal",
            "discount",
            "grand_total",
            "items",
            "created_at",
        ]
