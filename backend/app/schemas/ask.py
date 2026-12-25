from typing import List, Optional
from pydantic import BaseModel, Field


class AskMatchRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=400)


class AskMatchResponse(BaseModel):
    answer: str
    grounded: bool = True
    sources: Optional[List[str]] = None
