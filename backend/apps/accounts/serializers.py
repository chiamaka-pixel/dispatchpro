from rest_framework import serializers

from apps.companies.serializers import CompanySerializer

from .models import User


class UserSerializer(serializers.ModelSerializer):
    company = CompanySerializer(read_only=True)

    class Meta:
        model = User
        fields = ("id", "email", "full_name", "phone", "role", "company")
        read_only_fields = fields