from rest_framework.test import APIClient


def test_health_is_public_and_simple():
    res = APIClient().get("/api/v1/health/", secure=True)
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_health_reveals_nothing_else():
    res = APIClient().get("/api/v1/health/", secure=True)
    assert set(res.json().keys()) == {"status"}