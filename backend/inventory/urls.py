
from django.urls import path

from .views import (
    LoginView,
    ProductListCreateView,
    ProductDetailView,
    CustomerListCreateView,
    CustomerDetailView,
    BillListCreateView,
    BillDetailView,
)

urlpatterns = [
    path("login/", LoginView.as_view(), name="login"),

    path("products/", ProductListCreateView.as_view(), name="products"),
    path(
        "products/<int:pk>/",
        ProductDetailView.as_view(),
        name="product-detail"
    ),

    path("customers/", CustomerListCreateView.as_view(), name="customers"),
    path(
        "customers/<int:pk>/",
        CustomerDetailView.as_view(),
        name="customer-detail"
    ),

    path("bills/", BillListCreateView.as_view(), name="bills"),
    path("bills/<int:pk>/", BillDetailView.as_view(), name="bill-detail"),
]
