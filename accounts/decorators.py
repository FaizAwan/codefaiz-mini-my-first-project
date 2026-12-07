from functools import wraps

from django.http import JsonResponse
from django.shortcuts import redirect
from django.urls import reverse


def tenant_required(view):
    """For HTML pages: redirect anonymous users to login. Superusers without a tenant are sent to the super admin."""

    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect(f"{reverse('login')}?next={request.path}")
        if request.tenant is None:
            if request.user.is_superuser:
                return redirect("superadmin:dashboard")
            return redirect("login")
        return view(request, *args, **kwargs)

    return wrapper


def api_tenant_required(view):
    """For JSON endpoints: return 401/403 instead of redirecting."""

    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"ok": False, "error": "Please log in."}, status=401)
        if request.tenant is None:
            return JsonResponse({"ok": False, "error": "No tenant for this account."}, status=403)
        return view(request, *args, **kwargs)

    return wrapper