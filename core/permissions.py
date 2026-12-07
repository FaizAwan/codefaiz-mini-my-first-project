from core.models import Chat


def user_can_access_chat(user, tenant, chat_id):
    """A user may use a chat only if it is in the same tenant AND they are a participant."""
    if tenant is None:
        return None
    return (
        Chat.objects.for_tenant(tenant)
        .filter(pk=chat_id, participants=user)
        .first()
    )