from django.urls import path

from . import views

app_name = "billing"

urlpatterns = [
    path("", views.subscribe, name="subscribe"),
    path("pay/<str:method>/", views.start_gateway_payment, name="pay"),
    path("callback/<str:method>/", views.gateway_callback, name="callback"),
    path("bank-transfer/", views.bank_transfer, name="bank_transfer"),
    path("status/", views.payment_status, name="status"),
]