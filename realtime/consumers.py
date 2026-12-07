"""WebSocket consumer: one group per chat. Saves each message BEFORE broadcasting it."""
import json

from asgiref.sync import sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone

from core.models import Chat, Message


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        user = self.scope.get("user")
        self.chat_id = self.scope["url_route"]["kwargs"]["chat_id"]
        if not user or not user.is_authenticated or user.tenant_id is None:
            await self.close(code=4401)
            return
        self.user = user
        self.tenant_id = user.tenant_id
        allowed = await self._check_membership()
        if not allowed:
            await self.close(code=4403)
            return
        self.group_name = f"chat_{self.chat_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        if not text_data:
            return
        data = json.loads(text_data)
        kind = data.get("type")
        if kind == "message":
            body = (data.get("body") or "").strip()
            if not body:
                return
            message = await self._save_message(body)
            await self.channel_layer.group_send(self.group_name, {"type": "chat.message", "message": message})
        elif kind == "read":
            await self._mark_read()
            await self.channel_layer.group_send(
                self.group_name, {"type": "chat.read", "reader_id": self.user.pk}
            )

    async def chat_message(self, event):
        """Runs on each recipient's socket. Marks delivered when a recipient (not the sender) receives it."""
        message = event["message"]
        if message["sender_id"] != self.user.pk:
            await self._mark_delivered(message["id"])
            message["status"] = "delivered"
            await self.channel_layer.group_send(
                self.group_name, {"type": "chat.status", "message_id": message["id"], "status": "delivered"}
            )
        await self.send(text_data=json.dumps({"type": "message", "message": message}))

    async def chat_status(self, event):
        await self.send(text_data=json.dumps({"type": "status", **{k: v for k, v in event.items() if k != "type"}}))

    async def chat_read(self, event):
        await self.send(text_data=json.dumps({"type": "read", "reader_id": event["reader_id"]}))

    @sync_to_async
    def _check_membership(self):
        return Chat.objects.filter(
            pk=self.chat_id, tenant_id=self.tenant_id, participants=self.user
        ).exists()

    @sync_to_async
    def _save_message(self, body):
        chat = Chat.objects.get(pk=self.chat_id, tenant_id=self.tenant_id)
        msg = Message.objects.create(tenant_id=self.tenant_id, chat=chat, sender=self.user, body=body)
        chat.save(update_fields=["updated_at"])
        return {
            "id": msg.pk,
            "chat_id": chat.pk,
            "sender_id": self.user.pk,
            "sender_name": self.user.get_full_name() or self.user.username,
            "body": msg.body,
            "status": msg.status,
            "created_at": msg.created_at.isoformat(),
        }

    @sync_to_async
    def _mark_delivered(self, message_id):
        Message.objects.filter(
            pk=message_id, tenant_id=self.tenant_id, chat_id=self.chat_id, status=Message.STATUS_SENT
        ).update(status=Message.STATUS_DELIVERED, delivered_at=timezone.now())

    @sync_to_async
    def _mark_read(self):
        Message.objects.filter(
            tenant_id=self.tenant_id, chat_id=self.chat_id
        ).exclude(sender=self.user).exclude(status=Message.STATUS_READ).update(
            status=Message.STATUS_READ, read_at=timezone.now()
        )