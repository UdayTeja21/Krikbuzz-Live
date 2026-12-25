import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_security_headers_present(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert "microphone=(self)" in (res.headers.get("permissions-policy") or "")


@pytest.mark.asyncio
async def test_profile_avatar_color_and_push_endpoint_validation(client: AsyncClient):
    signup_res = await client.post(
        "/api/auth/signup",
        json={"email": "secfan@example.com", "password": "password123", "name": "Sec Fan"},
        headers={"X-Forwarded-For": "198.51.100.10"},
    )
    assert signup_res.status_code == 200
    token = signup_res.json()["token"]

    # Reject invalid avatar_color (e.g., CSS injection attempt)
    bad_color = await client.patch(
        "/api/auth/me",
        json={"avatar_color": "red; background: url(x)"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert bad_color.status_code == 422

    # Accept valid hex color
    good_color = await client.patch(
        "/api/auth/me",
        json={"avatar_color": "#14532D"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert good_color.status_code == 200

    # Reject non-HTTPS push endpoint
    bad_push = await client.post(
        "/api/notifications/subscribe",
        json={
            "endpoint": "http://evil.example.com/push",
            "keys": {"p256dh": "1234567890abcdef", "auth": "1234567890abcdef"},
        },
    )
    assert bad_push.status_code == 422


@pytest.mark.asyncio
async def test_login_rate_limiting(client: AsyncClient):
    headers = {"X-Forwarded-For": "198.51.100.99"}
    for _ in range(10):
        res = await client.post(
            "/api/auth/login",
            json={"email": "nobody@example.com", "password": "wrongpassword"},
            headers=headers,
        )
        assert res.status_code == 401

    blocked = await client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "wrongpassword"},
        headers=headers,
    )
    assert blocked.status_code == 429
