import uuid
from decimal import Decimal

from django.conf import settings
from django.contrib import messages
from django.http import HttpResponseBadRequest, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from accounts.decorators import tenant_required

from . import gateways
from .forms import BankTransferForm
from .models import Payment, Plan, Subscription


def _current_plan():
    plan, _ = Plan.objects.get_or_create(
        name="Team Plan",
        defaults={"price_pkr": Decimal(settings.TENANT_PRICE_PKR), "duration_days": settings.SUBSCRIPTION_DAYS},
    )
    return plan


@tenant_required
def subscribe(request):
    """Shows the paid plan with pay options. Blocked tenants land here."""
    tenant = request.tenant
    active = tenant.has_active_subscription
    return render(
        request,
        "billing/subscribe.html",
        {"plan": _current_plan(), "active": active, "payments": tenant.payments.all()[:10]},
    )


@tenant_required
@require_http_methods(["POST"])
def start_gateway_payment(request, method):
    """Create a pending payment and send the browser to the chosen gateway."""
    if method not in ("jazzcash", "easypaisa", "card"):
        return HttpResponseBadRequest("Unknown method.")
    plan = _current_plan()
    sub = Subscription.objects.create(tenant=request.tenant, plan=plan, status="pending")
    reference = f"CF{uuid.uuid4().hex[:16].upper()}"
    Payment.objects.create(
        tenant=request.tenant,
        subscription=sub,
        method=method,
        amount_pkr=plan.price_pkr,
        reference=reference,
    )
    return_url = f"{settings.PUBLIC_BASE_URL}/billing/callback/{method}/"
    if method == "jazzcash":
        fields = gateways.build_jazzcash_form(reference, plan.price_pkr, return_url)
    elif method == "easypaisa":
        fields = gateways.build_easypaisa_redirect(reference, plan.price_pkr, return_url)
    else:
        fields = {"orderId": reference, "amount": str(plan.price_pkr), "returnUrl": return_url}
    return render(request, "billing/redirect_to_gateway.html", {"method": method, "fields": fields})


@csrf_exempt
@require_http_methods(["POST", "GET"])
def gateway_callback(request, method):
    """Gateway calls this URL. We verify the signature BEFORE marking the payment paid."""
    data = request.POST.dict() or request.GET.dict()
    verifier = {
        "jazzcash": gateways.verify_jazzcash_callback,
        "easypaisa": gateways.verify_easypaisa_callback,
        "card": gateways.verify_card_callback,
    }.get(method)
    if verifier is None:
        return HttpResponseBadRequest("Unknown method.")
    if not verifier(data):
        return HttpResponseBadRequest("Signature check failed.")
    reference = data.get("pp_TxnRefNo") or data.get("orderId") or ""
    payment = Payment.objects.filter(reference=reference, method=method).select_related("subscription").first()
    if payment is None:
        return HttpResponseBadRequest("Unknown payment.")
    success = data.get("pp_ResponseCode") in ("000", None) or data.get("status") == "paid"
    if success and payment.status != "paid":
        payment.status = "paid"
        payment.confirmed_at = __import__("django.utils.timezone", fromlist=["now"]).now()
        payment.save()
        payment.subscription.activate()
    elif not success:
        payment.status = "failed"
        payment.save()
    return redirect("billing:subscribe")


@tenant_required
@require_http_methods(["GET", "POST"])
def bank_transfer(request):
    """Tenant uploads a bank receipt. A super admin must approve it before the subscription starts."""
    plan = _current_plan()
    if request.method == "POST":
        form = BankTransferForm(request.POST, request.FILES)
        if form.is_valid():
            sub = Subscription.objects.create(tenant=request.tenant, plan=plan, status="pending")
            payment = form.save(commit=False)
            payment.tenant = request.tenant
            payment.subscription = sub
            payment.method = "bank"
            payment.amount_pkr = plan.price_pkr
            payment.save()
            messages.success(request, "Receipt received. A super admin will approve it shortly.")
            return redirect("billing:subscribe")
    else:
        form = BankTransferForm()
    return render(request, "billing/bank_transfer.html", {"form": form, "plan": plan})


@tenant_required
def payment_status(request):
    payments = request.tenant.payments.all()
    return JsonResponse({"ok": True, "items": [
        {"reference": p.reference, "method": p.method, "status": p.status, "amount": str(p.amount_pkr)}
        for p in payments[:50]
    ]})