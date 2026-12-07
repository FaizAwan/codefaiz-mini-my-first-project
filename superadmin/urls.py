from django.urls import path

from . import views

app_name = "superadmin"

urlpatterns = [
    path("", views.dashboard, name="dashboard"),
    path("tenants/", views.tenants, name="tenants"),
    path("tenants/<int:pk>/toggle/", views.tenant_toggle, name="tenant_toggle"),
    path("plans/", views.plans, name="plans"),
    path("plans/save/", views.plan_save, name="plan_save"),
    path("payments/", views.payments, name="payments"),
    path("payments/<int:pk>/approve/", views.payment_approve, name="payment_approve"),
    path("payments/<int:pk>/reject/", views.payment_reject, name="payment_reject"),
    path("api/stats/", views.api_stats, name="api_stats"),
]