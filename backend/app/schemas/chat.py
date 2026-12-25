from datetime import datetime
from typing import List
from pydantic import BaseModel, Field


class ChatCreateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)


class ChatMessageResponse(BaseModel):
    id: int
    user_id: int
    user_name: str
    avatar_color: str
    match_id: str
    message: str
    moderation_status: str
    created_at: datetime


class ChatListResponse(BaseModel):
    messages: List[ChatMessageResponse]
