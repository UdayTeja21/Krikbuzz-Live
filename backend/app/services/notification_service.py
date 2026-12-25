import json
import logging
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.notification import Notification, PushSubscription

logger = logging.getLogger(__name__)


async def save_push_subscription(
    db: AsyncSession,
    endpoint: str,
    p256dh: str,
    auth: str,
    user_id: Optional[int] = None,
) -> PushSubscription:
    res = await db.execute(select(PushSubscription).where(PushSubscription.endpoint == endpoint))
    sub = res.scalar_one_or_none()
    if sub:
        sub.p256dh = p256dh
        sub.auth = auth
        if user_id is not None:
            sub.user_id = user_id
    else:
        sub = PushSubscription(user_id=user_id, endpoint=endpoint, p256dh=p256dh, auth=auth)
        db.add(sub)
    await db.commit()
    await db.refresh(sub)
    return sub


async def send_wicket_push_notifications(
    db: AsyncSession, match_id: str, title: str, body: str
) -> None:
    settings = get_settings()
    if not settings.VAPID_PRIVATE_KEY or not settings.VAPID_PUBLIC_KEY:
        return

    res = await db.execute(select(PushSubscription))
    subs = list(res.scalars().all())
    if not subs:
        return

    try:
        from pywebpush import webpush, WebPushException
    except ImportError:
        return

    payload = json.dumps({"title": title, "body": body, "matchId": match_id, "url": f"/matches/{match_id}"})
    for sub in subs:
        try:
            webpush(
                subscription_info={
                    "endpoint": sub.endpoint,
                    "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
                },
                data=payload,
                vapid_private_key=settings.VAPID_PRIVATE_KEY,
                vapid_claims={"sub": settings.VAPID_SUBJECT},
            )
        except Exception as exc:
            logger.debug("WebPush delivery skipped/failed for %s: %s", sub.endpoint[:40], exc)


async def list_user_notifications(db: AsyncSession, user_id: int) -> list[Notification]:
    res = await db.execute(
        select(Notification)
        .where(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .limit(30)
    )
    return list(res.scalars().all())
