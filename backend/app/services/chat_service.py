from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.moderation import moderate_chat_message
from app.models.chat import ChatMessage
from app.models.match import Match
from app.models.user import User
from app.schemas.chat import ChatMessageResponse
from app.websocket.events import format_chat_event
from app.websocket.manager import ws_manager
from app.websocket.redis_pubsub import redis_coordinator


async def post_chat_message(
    db: AsyncSession,
    user: User,
    match_id: str,
    text: str,
) -> ChatMessageResponse:
    match_res = await db.execute(select(Match.id).where(Match.id == match_id))
    if match_res.scalar_one_or_none() is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    # Enforce 5 messages per 10 seconds per user via Redis
    rate_key = f"rate:chat:{user.id}"
    allowed_rate = await redis_coordinator.check_rate_limit(
        rate_key, max_requests=5, window_seconds=10
    )
    if not allowed_rate:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded: maximum 5 messages per 10 seconds.",
        )

    # AI moderation before saving or broadcasting
    is_allowed, reason = await moderate_chat_message(text)
    if not is_allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=reason or "Message rejected by content moderation.",
        )

    msg = ChatMessage(
        user_id=user.id,
        match_id=match_id,
        message=text.strip(),
        moderation_status="approved",
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)

    event = format_chat_event(
        message_id=msg.id,
        match_id=match_id,
        user_id=user.id,
        user_name=user.name,
        avatar_color=user.avatar_color,
        text=msg.message,
        created_at=msg.created_at.isoformat(),
    )
    await ws_manager.publish_event(match_id, event)

    return ChatMessageResponse(
        id=msg.id,
        user_id=user.id,
        user_name=user.name,
        avatar_color=user.avatar_color,
        match_id=match_id,
        message=msg.message,
        moderation_status=msg.moderation_status,
        created_at=msg.created_at,
    )


async def list_chat_messages(
    db: AsyncSession, match_id: str, limit: int = 50
) -> list[ChatMessageResponse]:
    stmt = (
        select(ChatMessage, User)
        .join(User, ChatMessage.user_id == User.id)
        .where(ChatMessage.match_id == match_id, ChatMessage.moderation_status == "approved")
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
    )
    res = await db.execute(stmt)
    rows = list(reversed(res.all()))
    return [
        ChatMessageResponse(
            id=msg.id,
            user_id=usr.id,
            user_name=usr.name,
            avatar_color=usr.avatar_color,
            match_id=msg.match_id,
            message=msg.message,
            moderation_status=msg.moderation_status,
            created_at=msg.created_at,
        )
        for msg, usr in rows
    ]
