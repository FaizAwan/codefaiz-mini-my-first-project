from django.urls import path

from . import views

app_name = "core"

urlpatterns = [
    path("", views.app_home, name="app_home"),
    path("dashboard/", views.dashboard_page, name="dashboard"),
    path("dashboard/report/", views.report_page, name="report"),
    path("contacts/", views.contacts_page, name="contacts"),
    path("chats/", views.chats_page, name="chats"),
    path("groups/", views.groups_page, name="groups"),
    path("messages/", views.messages_page, name="messages"),
    path("media/", views.media_page, name="media"),

    path("api/dashboard/", views.dashboard_data, name="api_dashboard"),
    path("api/contacts/", views.contacts_list, name="api_contacts"),
    path("api/contacts/create/", views.contacts_create, name="api_contacts_create"),
    path("api/contacts/<int:pk>/update/", views.contacts_update, name="api_contacts_update"),
    path("api/contacts/<int:pk>/delete/", views.contacts_delete, name="api_contacts_delete"),
    path("api/groups/", views.groups_list, name="api_groups"),
    path("api/groups/create/", views.groups_create, name="api_groups_create"),
    path("api/groups/<int:pk>/update/", views.groups_update, name="api_groups_update"),
    path("api/groups/<int:pk>/delete/", views.groups_delete, name="api_groups_delete"),
    path("api/chats/", views.chats_list, name="api_chats"),
    path("api/chats/direct/", views.chats_create_direct, name="api_chats_direct"),
    path("api/chats/<int:pk>/delete/", views.chats_delete, name="api_chats_delete"),
    path("api/media/", views.media_list, name="api_media"),
    path("api/media/<int:message_id>/upload/", views.media_upload, name="api_media_upload"),
    path("api/media/<int:pk>/delete/", views.media_delete, name="api_media_delete"),
    path("api/messages/search/", views.messages_search, name="api_messages_search"),
    path("api/messages/<int:pk>/delete/", views.messages_delete, name="api_messages_delete"),
]