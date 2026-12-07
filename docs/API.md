# JSON endpoints (used by fetch)

All endpoints require a logged-in user with a tenant. The server filters every query by `request.tenant`. POST requests need the CSRF token, which `window.api()` in `base.html` sends automatically.

| Area | Method | URL |
|---|---|---|
| Contacts | GET | /app/api/contacts/?q= |
| Contacts | POST | /app/api/contacts/create/ |
| Contacts | POST | /app/api/contacts/<id>/update/ |
| Contacts | POST | /app/api/contacts/<id>/delete/ |
| Groups | GET | /app/api/groups/?q= |
| Groups | POST | /app/api/groups/create/ |
| Chats | GET | /app/api/chats/ |
| Chats | POST | /app/api/chats/direct/ |
| Media | GET | /app/api/media/?kind= |
| Media | POST | /app/api/media/<message_id>/upload/ |
| Messages | GET | /api/messages/chat/<chat_id>/ |
| Messages | POST | /api/messages/chat/<chat_id>/read/ |
| Messages | GET | /api/messages/undelivered/ (offline sync) |
| Dashboard | GET | /app/api/dashboard/ |
| Contact form | POST | /api/contact/ |

WebSocket: `ws://<host>/ws/chat/<chat_id>/` sends `{"type":"message","body":"..."}` and `{"type":"read"}`.