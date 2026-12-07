from django.urls import path

from core import views as core_views

from . import views

app_name = "realtime"

urlpatterns = [
    path("messages/undelivered/", views.undelivered_messages, name="undelivered"),
    path("messages/chat/<int:chat_id>/", views.chat_messages, name="chat_messages"),
    path("messages/chat/<int:chat_id>/read/", views.mark_chat_read, name="mark_read"),
    path("messages/search/", core_views.messages_search, name="messages_search"),
]