"""Resolves request.tenant and blocks tenants whose subscription is unpaid or expired."""
from django.shortcuts import redirect
from django.urls import reverse

# Paths that a blocked tenant may still use (to pay, log out, or see public pages).
OPEN_PREFIXES = ("/accounts/", "/billing/", "/static/", "/media/", "/django-admin/", "/superadmin/", "/api/payments/callback/")
PUBLIC_PATHS = {"/", "/about/", "/features/", "/services/", "/contact/", "/accounts/login/", "/accounts/signup/"}


class TenantMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.tenant = None
        user = getattr(request, "user", None)
        if user and user.is_authenticated and user.tenant_id:
            request.tenant = user.tenant
            path = request.path
            allowed = path.startswith(OPEN_PREFIXES) or path in PUBLIC_PATHS
            if not allowed and not request.tenant.has_active_subscription and not user.is_superuser:
                return redirect(reverse("billing:subscribe"))
        return self.get_response(request)