from django.core.exceptions import ValidationError

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
ALLOWED_AUDIO_TYPES = {"audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "audio/wav"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_AUDIO_BYTES = 20 * 1024 * 1024


def validate_upload(uploaded, kind):
    """Check MIME type and size before saving a file. Never trust the file name."""
    if kind == "image":
        allowed, limit = ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES
    elif kind == "voice":
        allowed, limit = ALLOWED_AUDIO_TYPES, MAX_AUDIO_BYTES
    else:
        raise ValidationError("Unknown media kind.")
    if uploaded.content_type not in allowed:
        raise ValidationError("This file type is not allowed.")
    if uploaded.size > limit:
        raise ValidationError("File is too large.")