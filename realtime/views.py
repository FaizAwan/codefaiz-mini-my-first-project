"""Offline sync: a phone that was offline asks for messages it has not received yet."""
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from accounts.decorators import api_tenant_required
from core.models import Message


@api_tenant_required
@require_http_methods(["GET"])
def undelivered_messages(request):
    """Returns messages sent to this user's chats that are still 'sent' (not yet delivered) and not by this user."""
    qs = (
        Message.objects.for_tenant(request.tenant)
        .filter(chat__participants=request.user, status=Message.STATUS_SENT)
        .exclude(sender=request.user)
        .select_related("sender", "chat")
        .order_by("created_at")[:500]
    )
    ids = list(qs.values_list("pk", flat=True))
    Message.objects.for_tenant(request.tenant).filter(pk__in=ids, status=Message.STATUS_SENT).update(
        status=Message.STATUS_DELIVERED
    )
    items = [
        {
            "id": m.pk,
            "chat_id": m.chat_id,
            "sender_id": m.sender_id,
            "sender_name": m.sender.get_full_name() or m.sender.username,
            "body": m.body,
            "status": Message.STATUS_DELIVERED,
            "created_at": m.created_at.isoformat(),
        }
        for m in qs
    ]
    return JsonResponse({"ok": True, "items": items})


@api_tenant_required
@require_http_methods(["POST"])
def mark_chat_read(request, chat_id):
    """Called by the chat page when it is opened. Marks incoming messages as read."""
    from django.utils import timezone

    updated = (
        Message.objects.for_tenant(request.tenant)
        .filter(chat_id=chat_id, chat__participants=request.user)
        .exclude(sender=request.user)
        .exclude(status=Message.STATUS_READ)
        .update(status=Message.STATUS_READ, read_at=timezone.now())
    )
    return JsonResponse({"ok": True, "updated": updated})


@api_tenant_required
@require_http_methods(["GET"])
def chat_messages(request, chat_id):
    qs = (
        Message.objects.for_tenant(request.tenant)
        .filter(chat_id=chat_id, chat__participants=request.user)
        .select_related("sender")
        .order_by("created_at")[:200]
    )
    items = [
        {
            "id": m.pk,
            "chat_id": m.chat_id,
            "sender_id": m.sender_id,
            "sender_name": m.sender.get_full_name() or m.sender.username,
            "body": m.body,
            "status": m.status,
            "created_at": m.created_at.isoformat(),
        }
        for m in qs
    ]
    return JsonResponse({"ok": True, "items": items})