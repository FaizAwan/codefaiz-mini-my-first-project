from django import forms

from .models import Payment


class BankTransferForm(forms.ModelForm):
    class Meta:
        model = Payment
        fields = ["reference", "receipt", "note"]
        labels = {"reference": "Bank transaction ID", "receipt": "Receipt (image or PDF)", "note": "Note"}

    def clean_receipt(self):
        f = self.cleaned_data.get("receipt")
        if f and f.size > 5 * 1024 * 1024:
            raise forms.ValidationError("Receipt must be 5 MB or smaller.")
        return f