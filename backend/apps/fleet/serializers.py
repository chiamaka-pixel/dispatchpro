from rest_framework import serializers

from .models import DriverProfile


class DriverListSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    active_jobs = serializers.IntegerField(read_only=True)

    class Meta:
        model = DriverProfile
        fields = ("id", "full_name", "phone", "availability", "active_jobs")
        read_only_fields = fields