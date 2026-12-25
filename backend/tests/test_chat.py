import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_chat_moderation_and_rate_limit(client: AsyncClient):
    user1 = await client.post(
        "/api/auth/signup",
        json={"email": "chatter1@example.com", "password": "password123", "name": "Chatter One"},
    )
    h1 = {"Authorization": f"Bearer {user1.json()['token']}"}

    # Normal cricket chat works (up to 5 per 10s)
    for i in range(5):
        ok = await client.post(
            "/api/matches/demo/chat",
            json={"text": f"What a fantastic boundary #{i + 1}!"},
            headers=h1,
        )
        assert ok.status_code == 200

    # 6th message within 10s hits rate limit (429)
    rate_limited = await client.post(
        "/api/matches/demo/chat",
        json={"text": "One more message!"},
        headers=h1,
    )
    assert rate_limited.status_code == 429

    # Abusive message returns HTTP 422
    user2 = await client.post(
        "/api/auth/signup",
        json={"email": "chatter2@example.com", "password": "password123", "name": "Chatter Two"},
    )
    h2 = {"Authorization": f"Bearer {user2.json()['token']}"}
    abusive = await client.post(
        "/api/matches/demo/chat",
        json={"text": "fuck you asshole"},
        headers=h2,
    )
    assert abusive.status_code == 422
