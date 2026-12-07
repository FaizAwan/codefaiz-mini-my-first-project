"""JSON views used by the app pages through fetch(). Every query uses request.tenant."""
import json

from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from accounts.decorators import api_tenant_required, tenant_required
from realtime.models import Message  # noqa: F401  (imported for clarity; defined in core.models)

from .models import Chat, Contact, Group, Media, Message as CoreMessage
from .validators import validate_upload
from django.core.exceptions import ValidationError


def _body(request):
    try:
        return json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return None


def _contact_dict(c):
    return {"id": c.pk, "name": c.name, "phone": c.phone, "email": c.email}


def _group_dict(g):
    return {
        "id": g.pk,
        "name": g.name,
        "description": g.description,
        "members": g.members.count(),
    }


def _chat_dict(c):
    return {"id": c.pk, "kind": c.kind, "group_id": c.group_id, "updated_at": c.updated_at.isoformat()}


# ---------- Pages ----------

@tenant_required
def app_home(request):
    return render(request, "core/app_home.html")


@tenant_required
def contacts_page(request):
    return render(request, "core/contacts.html")


@tenant_required
def chats_page(request):
    return render(request, "core/chats.html")


@tenant_required
def groups_page(request):
    return render(request, "core/groups.html")


@tenant_required
def messages_page(request):
    return render(request, "core/messages.html")


@tenant_required
def media_page(request):
    return render(request, "core/media.html")


# ---------- Contacts ----------

@api_tenant_required
@require_http_methods(["GET"])
def contacts_list(request):
    q = (request.GET.get("q") or "").strip()
    qs = Contact.objects.for_tenant(request.tenant).filter(owner=request.user)
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(phone__icontains=q) | Q(email__icontains=q))
    return JsonResponse({"ok": True, "items": [_contact_dict(c) for c in qs[:200]]})


@api_tenant_required
@require_http_methods(["POST"])
def contacts_create(request):
    data = _body(request)
    if data is None or not (data.get("name") or "").strip():
        return JsonResponse({"ok": False, "error": "Name is required."}, status=400)
    c = Contact.objects.create(
        tenant=request.tenant,
        owner=request.user,
        name=data["name"].strip(),
        phone=(data.get("phone") or "").strip(),
        email=(data.get("email") or "").strip(),
    )
    return JsonResponse({"ok": True, "item": _contact_dict(c)}, status=201)


@api_tenant_required
@require_http_methods(["POST"])
def contacts_update(request, pk):
    c = get_object_or_404(Contact.objects.for_tenant(request.tenant), pk=pk, owner=request.user)
    data = _body(request) or {}
    for field in ("name", "phone", "email"):
        if field in data:
            setattr(c, field, (data[field] or "").strip())
    c.save()
    return JsonResponse({"ok": True, "item": _contact_dict(c)})


@api_tenant_required
@require_http_methods(["POST"])
def contacts_delete(request, pk):
    c = get_object_or_404(Contact.objects.for_tenant(request.tenant), pk=pk, owner=request.user)
    c.delete()
    return JsonResponse({"ok": True})


# ---------- Groups ----------

@api_tenant_required
@require_http_methods(["GET"])
def groups_list(request):
    q = (request.GET.get("q") or "").strip()
    qs = Group.objects.for_tenant(request.tenant).filter(members=request.user).distinct()
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(description__icontains=q))
    return JsonResponse({"ok": True, "items": [_group_dict(g) for g in qs[:200]]})


@api_tenant_required
@require_http_methods(["POST"])
def groups_create(request):
    data = _body(request)
    if data is None or not (data.get("name") or "").strip():
        return JsonResponse({"ok": False, "error": "Group name is required."}, status=400)
    g = Group.objects.create(
        tenant=request.tenant,
        name=data["name"].strip(),
        description=(data.get("description") or "").strip(),
        created_by=request.user,
    )
    g.members.add(request.user)
    Chat.objects.create(tenant=request.tenant, kind="group", group=g).participants.add(request.user)
    return JsonResponse({"ok": True, "item": _group_dict(g)}, status=201)


@api_tenant_required
@require_http_methods(["POST"])
def groups_update(request, pk):
    g = get_object_or_404(Group.objects.for_tenant(request.tenant), pk=pk, members=request.user)
    data = _body(request) or {}
    if "name" in data and data["name"].strip():
        g.name = data["name"].strip()
    if "description" in data:
        g.description = (data["description"] or "").strip()
    g.save()
    return JsonResponse({"ok": True, "item": _group_dict(g)})


@api_tenant_required
@require_http_methods(["POST"])
def groups_delete(request, pk):
    g = get_object_or_404(Group.objects.for_tenant(request.tenant), pk=pk, created_by=request.user)
    g.delete()
    return JsonResponse({"ok": True})


# ---------- Chats ----------

@api_tenant_required
@require_http_methods(["GET"])
def chats_list(request):
    qs = Chat.objects.for_tenant(request.tenant).filter(participants=request.user).distinct()
    return JsonResponse({"ok": True, "items": [_chat_dict(c) for c in qs[:200]]})


@api_tenant_required
@require_http_methods(["POST"])
def chats_create_direct(request):
    """Open or create a one-to-one chat with another user in the same tenant."""
    data = _body(request) or {}
    other_id = data.get("user_id")
    other = get_object_or_404(request.tenant.users.all(), pk=other_id)
    if other == request.user:
        return JsonResponse({"ok": False, "error": "You cannot chat with yourself."}, status=400)
    existing = (
        Chat.objects.for_tenant(request.tenant)
        .filter(kind="direct", participants=request.user)
        .filter(participants=other)
        .first()
    )
    if existing:
        return JsonResponse({"ok": True, "item": _chat_dict(existing)})
    chat = Chat.objects.create(tenant=request.tenant, kind="direct")
    chat.participants.add(request.user, other)
    return JsonResponse({"ok": True, "item": _chat_dict(chat)}, status=201)


@api_tenant_required
@require_http_methods(["POST"])
def chats_delete(request, pk):
    chat = get_object_or_404(Chat.objects.for_tenant(request.tenant), pk=pk, participants=request.user)
    chat.delete()
    return JsonResponse({"ok": True})


# ---------- Media ----------

@api_tenant_required
@require_http_methods(["GET"])
def media_list(request):
    kind = request.GET.get("kind", "")
    qs = Media.objects.for_tenant(request.tenant).filter(message__sender=request.user)
    if kind in ("image", "voice"):
        qs = qs.filter(kind=kind)
    items = [
        {"id": m.pk, "kind": m.kind, "url": m.file.url, "size_bytes": m.size_bytes, "created_at": m.created_at.isoformat()}
        for m in qs[:200]
    ]
    return JsonResponse({"ok": True, "items": items})


@api_tenant_required
@require_http_methods(["POST"])
def media_upload(request, message_id):
    message = get_object_or_404(
        CoreMessage.objects.for_tenant(request.tenant), pk=message_id, sender=request.user
    )
    kind = request.POST.get("kind", "")
    upload = request.FILES.get("file")
    if not upload:
        return JsonResponse({"ok": False, "error": "No file received."}, status=400)
    try:
        validate_upload(upload, kind)
    except ValidationError as exc:
        return JsonResponse({"ok": False, "error": exc.messages[0]}, status=400)
    m = Media.objects.create(
        tenant=request.tenant, message=message, kind=kind, file=upload, size_bytes=upload.size
    )
    return JsonResponse({"ok": True, "item": {"id": m.pk, "url": m.file.url, "kind": m.kind}}, status=201)


@api_tenant_required
@require_http_methods(["POST"])
def media_delete(request, pk):
    m = get_object_or_404(Media.objects.for_tenant(request.tenant), pk=pk, message__sender=request.user)
    m.file.delete(save=False)
    m.delete()
    return JsonResponse({"ok": True})


# ---------- Messages search ----------

@api_tenant_required
@require_http_methods(["GET"])
def messages_search(request):
    q = (request.GET.get("q") or "").strip()
    qs = CoreMessage.objects.for_tenant(request.tenant).filter(chat__participants=request.user)
    if q:
        qs = qs.filter(body__icontains=q)
    items = [
        {"id": m.pk, "chat_id": m.chat_id, "body": m.body, "status": m.status, "created_at": m.created_at.isoformat()}
        for m in qs.order_by("-created_at")[:100]
    ]
    return JsonResponse({"ok": True, "items": items})


@api_tenant_required
@require_http_methods(["POST"])
def messages_delete(request, pk):
    m = get_object_or_404(CoreMessage.objects.for_tenant(request.tenant), pk=pk, sender=request.user)
    m.delete()
    return JsonResponse({"ok": True})


# ---------- Dashboard ----------

@api_tenant_required
@require_http_methods(["GET"])
def dashboard_data(request):
    t = request.tenant
    now = timezone.now()
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    data = {
        "users": t.users.filter(is_active=True).count(),
        "contacts": Contact.objects.for_tenant(t).count(),
        "chats": Chat.objects.for_tenant(t).count(),
        "groups": Group.objects.for_tenant(t).count(),
        "messages_total": CoreMessage.objects.for_tenant(t).count(),
        "messages_today": CoreMessage.objects.for_tenant(t).filter(created_at__gte=day_start).count(),
        "messages_read": CoreMessage.objects.for_tenant(t).filter(status="read").count(),
        "media_total": Media.objects.for_tenant(t).count(),
    }
    return JsonResponse({"ok": True, "data": data})


@tenant_required
def dashboard_page(request):
    return render(request, "core/dashboard.html")


@tenant_required
def report_page(request):
    t = request.tenant
    context = {
        "tenant": t,
        "generated": timezone.now(),
        "users": t.users.filter(is_active=True).count(),
        "contacts": Contact.objects.for_tenant(t).count(),
        "groups": Group.objects.for_tenant(t).count(),
        "messages_total": CoreMessage.objects.for_tenant(t).count(),
        "messages_read": CoreMessage.objects.for_tenant(t).filter(status="read").count(),
        "media_total": Media.objects.for_tenant(t).count(),
    }
    return render(request, "core/report.html", context)