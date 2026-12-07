"""Super admin panel. Only users with is_superuser can open these pages."""
from django.contrib import messages
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib.auth.decorators import user_passes_test
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from accounts.models import Tenant
from billing.models import Payment, Plan

superuser_required = user_passes_test(lambda u: u.is_authenticated and u.is_superuser, login_url="login")


@superuser_required
def dashboard(request):
    context = {
        "tenants": Tenant.objects.count(),
        "active": sum(1 for t in Tenant.objects.all() if t.has_active_subscription),
        "pending": Payment.objects.filter(status="pending", method="bank").count(),
        "revenue": sum(p.amount_pkr for p in Payment.objects.filter(status="paid")),
    }
    return render(request, "superadmin/dashboard.html", context)


@superuser_required
def tenants(request):
    q = (request.GET.get("q") or "").strip()
    qs = Tenant.objects.all()
    if q:
        qs = qs.filter(name__icontains=q)
    return render(request, "superadmin/tenants.html", {"tenants": qs, "q": q})


@superuser_required
@require_http_methods(["POST"])
def tenant_toggle(request, pk):
    tenant = get_object_or_404(Tenant, pk=pk)
    tenant.users.update(is_active=not tenant.users.filter(is_active=True).exists())
    messages.success(request, f"Updated access for {tenant.name}.")
    return redirect("superadmin:tenants")


@superuser_required
def plans(request):
    return render(request, "superadmin/plans.html", {"plans": Plan.objects.all()})


@superuser_required
@require_http_methods(["POST"])
def plan_save(request):
    name = (request.POST.get("name") or "").strip()
    price = request.POST.get("price_pkr") or "6000"
    days = request.POST.get("duration_days") or "30"
    if not name:
        messages.error(request, "Plan name is required.")
        return redirect("superadmin:plans")
    Plan.objects.update_or_create(name=name, defaults={"price_pkr": price, "duration_days": int(days)})
    messages.success(request, "Plan saved.")
    return redirect("superadmin:plans")


@superuser_required
def payments(request):
    status = request.GET.get("status", "pending")
    qs = Payment.objects.select_related("tenant", "subscription").order_by("-created_at")
    if status:
        qs = qs.filter(status=status)
    return render(request, "superadmin/payments.html", {"payments": qs, "status": status})


@superuser_required
@require_http_methods(["POST"])
def payment_approve(request, pk):
    p = get_object_or_404(Payment, pk=pk)
    if p.status != "paid":
        p.status = "paid"
        p.confirmed_at = timezone.now()
        p.save()
        p.subscription.activate()
    messages.success(request, f"Approved {p.reference}. Subscription is active.")
    return redirect("superadmin:payments")


@superuser_required
@require_http_methods(["POST"])
def payment_reject(request, pk):
    p = get_object_or_404(Payment, pk=pk)
    p.status = "rejected"
    p.save()
    messages.info(request, f"Rejected {p.reference}.")
    return redirect("superadmin:payments")


@superuser_required
def api_stats(request):
    return JsonResponse({"ok": True, "tenants": Tenant.objects.count()})