from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


class Plan(models.Model):
    name = models.CharField(max_length=60, unique=True)
    price_pkr = models.DecimalField(max_digits=10, decimal_places=2, default=settings.TENANT_PRICE_PKR)
    duration_days = models.PositiveIntegerField(default=settings.SUBSCRIPTION_DAYS)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} (PKR {self.price_pkr})"


class Subscription(models.Model):
    STATUS_CHOICES = [("pending", "Pending"), ("active", "Active"), ("expired", "Expired"), ("cancelled", "Cancelled")]
    tenant = models.ForeignKey("accounts.Tenant", on_delete=models.CASCADE, related_name="subscriptions")
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name="subscriptions")
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def activate(self):
        """Start the paid period from now (or extend from the current end date)."""
        now = timezone.now()
        start = now
        last = self.tenant.subscriptions.filter(status="active", ends_at__gt=now).order_by("-ends_at").first()
        if last:
            start = last.ends_at
        self.status = "active"
        self.starts_at = start
        self.ends_at = start + timedelta(days=self.plan.duration_days)
        self.save()

    def __str__(self):
        return f"{self.tenant} - {self.status}"


class Payment(models.Model):
    METHOD_CHOICES = [
        ("jazzcash", "JazzCash"),
        ("easypaisa", "EasyPaisa"),
        ("card", "Card"),
        ("bank", "Bank transfer"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
        ("rejected", "Rejected"),
    ]
    tenant = models.ForeignKey("accounts.Tenant", on_delete=models.CASCADE, related_name="payments")
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE, related_name="payments")
    method = models.CharField(max_length=12, choices=METHOD_CHOICES)
    amount_pkr = models.DecimalField(max_digits=10, decimal_places=2)
    reference = models.CharField(max_length=80, unique=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    receipt = models.FileField(upload_to="receipts/%Y/%m/", blank=True, null=True)
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.reference} ({self.method}, {self.status})"