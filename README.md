# CodeFaiz Messenger — Beginner Setup Guide

This project is a multi-tenant WhatsApp-style messenger built with Django 5, Django Channels, PostgreSQL and Redis.

The hosted preview on this site only shows the static landing page (`index.html`). The full app must run on your own computer.

## 1. What you need
- Python 3.12
- PostgreSQL 15 or newer
- Redis 6 or newer (used by Channels for real-time messages)
- Node.js 18+ (only to compile StyleX, optional for development)

## 2. Install the Python packages
```bash
python -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## 3. Create the PostgreSQL database
Open the PostgreSQL shell (`psql -U postgres`) and run:
```sql
CREATE USER messenger_user WITH PASSWORD 'change-this-password';
CREATE DATABASE messenger_db OWNER messenger_user;
```

## 4. Create your `.env` file
Copy `.env.example` to `.env` and fill in the values. Never commit `.env` to Git.

## 5. Run migrations
```bash
python manage.py migrate
```

## 6. Create the super admin
```bash
python manage.py createsuperuser
```
Super admins log in at `/superadmin/` and can approve payments and manage tenants.

## 7. Start Redis
```bash
redis-server
```

## 8. Run the server with Channels
```bash
python manage.py runserver
```
Django Channels serves both HTTP and WebSocket connections through ASGI. Open http://127.0.0.1:8000/

## 9. How tenants work
- Each business signs up and gets one `Tenant` row plus an admin `User` linked to it.
- Every table has a `tenant` column. Every query filters by the logged-in user's tenant.
- `TenantMiddleware` blocks any tenant whose subscription is unpaid or expired and redirects it to the billing page.

## 10. How payments work
- JazzCash, EasyPaisa and card payments call the gateway, then the gateway calls our callback URL. The callback is verified with the gateway's secret (see `billing/gateways.py`).
- Bank transfer: the tenant uploads a receipt. A super admin opens `/superadmin/payments/` and approves it. Approval activates the subscription for 30 days.

## 11. How real-time delivery works
- Each chat has a WebSocket group. When a user sends a message, the server saves it first, then broadcasts it to the group.
- When the recipient's socket receives it, the server marks the message **delivered**. When the recipient opens the chat, the messages become **read**.
- If a phone was offline, it calls `/api/messages/undelivered/` on reconnect to get messages it missed.

## 12. Run the tests
```bash
python manage.py test
```