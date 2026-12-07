from django.conf import settings
from django.db import models

from accounts.managers import TenantOwnedModel


class Contact(TenantOwnedModel):
    """A saved contact inside one tenant. The owner is the user who saved it."""

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="contacts")
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    linked_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        indexes = [models.Index(fields=["tenant", "owner"])]

    def __str__(self):
        return self.name


class Group(TenantOwnedModel):
    """A group chat with members. Membership decides who can open and post in it."""

    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    members = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name="group_memberships", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Chat(TenantOwnedModel):
    """A conversation. Either one-to-one (two members) or a group (group FK set)."""

    KIND_CHOICES = [("direct", "One-to-one"), ("group", "Group")]
    kind = models.CharField(max_length=10, choices=KIND_CHOICES, default="direct")
    group = models.OneToOneField(Group, on_delete=models.CASCADE, null=True, blank=True, related_name="chat")
    participants = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name="chats")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"Chat #{self.pk} ({self.kind})"


class Message(TenantOwnedModel):
    """A chat message. Status moves sent -> delivered -> read."""

    STATUS_SENT = "sent"
    STATUS_DELIVERED = "delivered"
    STATUS_READ = "read"
    STATUS_CHOICES = [(STATUS_SENT, "Sent"), (STATUS_DELIVERED, "Delivered"), (STATUS_READ, "Read")]

    chat = models.ForeignKey(Chat, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages")
    body = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_SENT)
    created_at = models.DateTimeField(auto_now_add=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["tenant", "chat", "created_at"]),
            models.Index(fields=["tenant", "status"]),
        ]

    def __str__(self):
        return self.body[:40]


class Media(TenantOwnedModel):
    """An image or voice note attached to a message."""

    KIND_CHOICES = [("image", "Image"), ("voice", "Voice note")]
    message = models.ForeignKey(Message, on_delete=models.CASCADE, related_name="media")
    kind = models.CharField(max_length=10, choices=KIND_CHOICES)
    file = models.FileField(upload_to="media/%Y/%m/")
    size_bytes = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.kind} #{self.pk}"