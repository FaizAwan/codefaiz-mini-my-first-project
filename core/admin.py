from django.contrib import admin

from .models import Chat, Contact, Group, Media, Message


@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ("name", "phone", "owner", "tenant")
    search_fields = ("name", "phone")
    list_filter = ("tenant",)


@admin.register(Group)
class GroupAdmin(admin.ModelAdmin):
    list_display = ("name", "tenant", "created_by")
    search_fields = ("name",)


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display = ("pk", "kind", "tenant", "updated_at")
    list_filter = ("kind", "tenant")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("pk", "chat", "sender", "status", "created_at")
    list_filter = ("status", "tenant")


@admin.register(Media)
class MediaAdmin(admin.ModelAdmin):
    list_display = ("pk", "kind", "message", "size_bytes", "created_at")
    list_filter = ("kind", "tenant")