from django import forms
from django.contrib.auth.forms import AuthenticationForm
from django.utils.text import slugify

from .models import Tenant, User


class LoginForm(AuthenticationForm):
    username = forms.CharField(label="Username or email", widget=forms.TextInput(attrs={"autocomplete": "username"}))


class SignupForm(forms.ModelForm):
    business_name = forms.CharField(max_length=150, label="Business name")
    password1 = forms.CharField(label="Password", widget=forms.PasswordInput, min_length=8)
    password2 = forms.CharField(label="Confirm password", widget=forms.PasswordInput)

    class Meta:
        model = User
        fields = ["username", "email", "first_name", "last_name", "phone"]

    def clean(self):
        cleaned = super().clean()
        if cleaned.get("password1") != cleaned.get("password2"):
            raise forms.ValidationError("Passwords do not match.")
        slug = slugify(cleaned.get("business_name", ""))
        if slug and Tenant.objects.filter(slug=slug).exists():
            raise forms.ValidationError("A business with this name already exists. Choose another name.")
        return cleaned

    def save_with_tenant(self):
        """Create the tenant and its admin user. The password is hashed by set_password."""
        data = self.cleaned_data
        tenant = Tenant.objects.create(name=data["business_name"], slug=slugify(data["business_name"]))
        user = super().save(commit=False)
        user.tenant = tenant
        user.is_tenant_admin = True
        user.set_password(data["password1"])
        user.save()
        return user, tenant