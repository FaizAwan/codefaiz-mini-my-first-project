"""Payment gateway stubs. Each function builds the request and verifies the callback signature.

Replace the endpoint and field names with the official sandbox docs of each gateway
before going live. The verification logic (HMAC over the sorted fields) is the important part to keep.
"""
import hashlib
import hmac
from urllib.parse import urlencode

from django.conf import settings


def build_jazzcash_form(reference, amount_pkr, return_url):
    """Return the POST fields that the browser sends to JazzCash (sandbox or live)."""
    fields = {
        "pp_MerchantID": settings.JAZZCASH_MERCHANT_ID,
        "pp_Password": settings.JAZZCASH_PASSWORD,
        "pp_TxnRefNo": reference,
        "pp_Amount": str(int(amount_pkr) * 100),
        "pp_Language": "EN",
        "pp_ReturnURL": return_url,
    }
    fields["pp_SecureHash"] = _sign(fields, settings.JAZZCASH_INTEGRITY_SALT)
    return fields


def verify_jazzcash_callback(data):
    """Return True only if the gateway signature matches our integrity salt."""
    received = data.get("pp_SecureHash", "")
    body = {k: v for k, v in data.items() if k != "pp_SecureHash"}
    return hmac.compare_digest(received, _sign(body, settings.JAZZCASH_INTEGRITY_SALT))


def build_easypaisa_redirect(reference, amount_pkr, return_url):
    fields = {
        "storeId": settings.EASYPAISA_STORE_ID,
        "orderId": reference,
        "transactionAmount": str(amount_pkr),
        "postBackURL": return_url,
    }
    fields["signature"] = _sign(fields, settings.EASYPAISA_HASH_KEY)
    return fields


def verify_easypaisa_callback(data):
    received = data.get("signature", "")
    body = {k: v for k, v in data.items() if k != "signature"}
    return hmac.compare_digest(received, _sign(body, settings.EASYPAISA_HASH_KEY))


def verify_card_callback(data):
    received = data.get("signature", "")
    body = {k: v for k, v in data.items() if k != "signature"}
    return hmac.compare_digest(received, _sign(body, settings.CARD_GATEWAY_SECRET))


def _sign(fields, secret):
    """HMAC-SHA256 over the fields sorted by name, joined as key=value&..."""
    message = urlencode(sorted((k, str(v)) for k, v in fields.items() if v is not None))
    return hmac.new(secret.encode(), message.encode(), hashlib.sha256).hexdigest()