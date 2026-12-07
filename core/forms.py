from django import forms

from .models import Chat, Contact, Group


class ContactForm(forms.ModelForm):
    class Meta:
        model = Contact
        fields = ["name", "phone", "email"]


class GroupForm(forms.ModelForm):
    class Meta:
        model = Group
        fields = ["name", "description"]


class ChatForm(forms.ModelForm):
    class Meta:
        model = Chat
        fields = ["kind"]