from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Tenant, User


@admin.register(Tenant)
class TenantAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")
    search_fields = ("name", "slug")


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (("Workspace", {"fields": ("tenant", "phone", "is_tenant_admin")}),)
    list_display = ("username", "email", "tenant", "is_tenant_admin", "is_staff")
    list_filter = ("tenant", "is_tenant_admin", "is_staff")