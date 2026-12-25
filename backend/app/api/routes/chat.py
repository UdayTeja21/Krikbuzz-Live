from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.chat import ChatCreateRequest, ChatListResponse, ChatMessageResponse
from app.services.chat_service import list_chat_messages, post_chat_message

router = APIRouter(prefix="/api/matches", tags=["chat"])


@router.post("/{match_id}/chat", response_model=ChatMessageResponse)
async def send_chat_message(
    match_id: str,
    payload: ChatCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ChatMessageResponse:
    return await post_chat_message(db, current_user, match_id, payload.text)


@router.get("/{match_id}/chat", response_model=ChatListResponse)
async def get_chat_messages(
    match_id: str,
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> ChatListResponse:
    messages = await list_chat_messages(db, match_id, limit=limit)
    return ChatListResponse(messages=messages)
