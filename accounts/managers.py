from django.db import models


class TenantQuerySet(models.QuerySet):
    def for_tenant(self, tenant):
        """Return only rows that belong to this tenant. Returns none() if tenant is missing."""
        if tenant is None:
            return self.none()
        return self.filter(tenant=tenant)


class TenantManager(models.Manager.from_queryset(TenantQuerySet)):
    """Use Model.objects.for_tenant(request.tenant) in every view."""
    pass


class TenantOwnedModel(models.Model):
    """Abstract base: adds a tenant foreign key and the tenant-scoped manager."""

    tenant = models.ForeignKey("accounts.Tenant", on_delete=models.CASCADE, related_name="+")

    objects = TenantManager()

    class Meta:
        abstract = True