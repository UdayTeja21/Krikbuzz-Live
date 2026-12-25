import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


@pytest.mark.asyncio
async def test_signup_and_login_and_password_hashed(
    client: AsyncClient, db_session: AsyncSession
):
    signup_res = await client.post(
        "/api/auth/signup",
        json={"email": "fan1@example.com", "password": "securepassword", "name": "Fan One"},
    )
    assert signup_res.status_code == 200
    data = signup_res.json()
    assert "token" in data
    assert data["user"]["email"] == "fan1@example.com"
    assert data["user"]["role"] == "fan"

    # Verify password is hashed in DB
    res = await db_session.execute(select(User).where(User.email == "fan1@example.com"))
    user = res.scalar_one()
    assert user.password_hash != "securepassword"
    assert user.password_hash.startswith("$2")

    # Login
    login_res = await client.post(
        "/api/auth/login",
        json={"email": "fan1@example.com", "password": "securepassword"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["id"] == data["user"]["id"]


@pytest.mark.asyncio
async def test_fan_cannot_access_admin_endpoint_but_admin_can(client: AsyncClient):
    fan_res = await client.post(
        "/api/auth/signup",
        json={"email": "ordinary@example.com", "password": "password123", "name": "Ordinary Fan"},
    )
    fan_token = fan_res.json()["token"]

    forbidden = await client.post(
        "/api/matches/demo/simulate",
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert forbidden.status_code == 403

    # Admin login
    admin_login = await client.post(
        "/api/auth/login",
        json={"email": "admin@krikbuzz.live", "password": "AdminPass123!"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["token"]
    assert admin_login.json()["user"]["role"] == "admin"

    allowed = await client.post(
        "/api/matches/demo/simulate",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert allowed.status_code == 200
    assert allowed.json()["status"] == "simulated"

    # Admin match status control
    fan_status = await client.post(
        "/api/matches/demo/status",
        json={"action": "complete"},
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert fan_status.status_code == 403

    admin_status = await client.post(
        "/api/matches/demo/status",
        json={"action": "reset"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_status.status_code == 200
    assert admin_status.json()["status"] == "live"
