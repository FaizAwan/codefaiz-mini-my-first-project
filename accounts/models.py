from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class Tenant(models.Model):
    """One business (workspace). All other data belongs to exactly one tenant."""

    name = models.CharField(max_length=150)
    slug = models.SlugField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    @property
    def has_active_subscription(self):
        """True only if a paid subscription has not expired yet."""
        sub = self.subscriptions.filter(status="active", ends_at__gt=timezone.now()).order_by("-ends_at").first()
        return sub is not None


class User(AbstractUser):
    """Custom user. Each user belongs to one tenant. Passwords are hashed by Django."""

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="users", null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    is_tenant_admin = models.BooleanField(default=False)

    def __str__(self):
        return self.get_full_name() or self.username