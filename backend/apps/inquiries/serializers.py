from rest_framework import serializers


class ContactSerializer(serializers.Serializer):
    name = serializers.CharField(min_length=2, max_length=100)
    company = serializers.CharField(min_length=2, max_length=150)
    contact = serializers.CharField(min_length=5, max_length=150)
    message = serializers.CharField(min_length=10, max_length=2000)
    # Honeypot: real people never see or fill this field.
    website = serializers.CharField(required=False, allow_blank=True, max_length=200)