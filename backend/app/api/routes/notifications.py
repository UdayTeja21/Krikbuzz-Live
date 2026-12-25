from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user, get_optional_user
from app.core.config import get_settings
from app.core.database import get_db
from app.models.user import User
from app.services.notification_service import list_user_notifications, save_push_subscription

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


class PushSubscriptionKeys(BaseModel):
    p256dh: str = Field(..., min_length=8, max_length=512)
    auth: str = Field(..., min_length=8, max_length=256)


class PushSubscribeRequest(BaseModel):
    endpoint: str = Field(..., min_length=10, max_length=2048)
    keys: PushSubscriptionKeys

    @field_validator("endpoint")
    @classmethod
    def validate_endpoint_scheme(cls, v: str) -> str:
        val = v.strip()
        if not (
            val.startswith("https://")
            or val.startswith("http://localhost")
            or val.startswith("http://127.0.0.1")
        ):
            raise ValueError("Push endpoint must use HTTPS.")
        return val


@router.get("/vapid-public-key")
async def get_vapid_public_key() -> dict:
    settings = get_settings()
    return {"publicKey": settings.VAPID_PUBLIC_KEY or ""}


@router.post("/subscribe")
async def subscribe_push(
    payload: PushSubscribeRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    await save_push_subscription(
        db,
        endpoint=payload.endpoint,
        p256dh=payload.keys.p256dh,
        auth=payload.keys.auth,
        user_id=current_user.id if current_user else None,
    )
    return {"status": "subscribed"}


@router.get("")
async def get_notifications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    items = await list_user_notifications(db, current_user.id)
    return {
        "notifications": [
            {
                "id": n.id,
                "match_id": n.match_id,
                "type": n.type,
                "title": n.title,
                "body": n.body,
                "read": n.read,
                "created_at": n.created_at.isoformat(),
            }
            for n in items
        ]
    }
