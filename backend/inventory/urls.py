
from django.urls import path
from .views import (
    LoginView,
    ProductListCreateView,
    ProductDetailView,
)

urlpatterns = [
    path("login/", LoginView.as_view(), name="login"),
    path("products/", ProductListCreateView.as_view(), name="products"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="product-detail"),
]
