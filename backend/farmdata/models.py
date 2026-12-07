from django.conf import settings
from django.db import models


class FarmData(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    fields = models.JSONField(default=list)
    events = models.JSONField(default=list)
    groups = models.JSONField(default=list)
    milk_records = models.JSONField(default=list)
    farm = models.JSONField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Farm data for {self.user.email or self.user.username}'


class SocialAccount(models.Model):
    PROVIDER_CHOICES = (
        ('google', 'Google'),
        ('microsoft', 'Microsoft'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='social_accounts')
    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    subject = models.CharField(max_length=255)
    email = models.EmailField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=('provider', 'subject'), name='unique_social_provider_subject'),
            models.UniqueConstraint(fields=('user', 'provider'), name='unique_user_social_provider'),
        ]

    def __str__(self):
        return f'{self.provider} account for user {self.user_id}'