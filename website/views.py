import json

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_http_methods

from .models import ContactMessage


def index(request):
    return render(request, "website/index.html")


def about(request):
    return render(request, "website/about.html")


def features(request):
    return render(request, "website/features.html")


def services(request):
    return render(request, "website/services.html")


def contact(request):
    return render(request, "website/contact.html")


@require_http_methods(["POST"])
def contact_submit(request):
    """Receives the contact form as JSON from fetch() and saves it to the database."""
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"ok": False, "error": "Invalid data."}, status=400)
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    message = (data.get("message") or "").strip()
    if not name or not email or not message:
        return JsonResponse({"ok": False, "error": "Please fill in all fields."}, status=400)
    ContactMessage.objects.create(name=name[:120], email=email[:254], message=message[:5000])
    return JsonResponse({"ok": True, "message": "Thanks. We will reply soon."}, status=201)