import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class NewsItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    url: str
    source: str
    summary: str | None
    published_at: datetime
    categories: list[str]


class RefreshResponse(BaseModel):
    inserted: int
    message: str
    errors: list[str] = Field(default_factory=list)


class ReasonRead(BaseModel):
    tag: str
    weight: float
    contribution: float


class ScoredNewsRead(BaseModel):
    id: uuid.UUID
    title: str
    url: str
    source: str
    summary: str | None
    published_at: datetime
    categories: list[str]

    score: float
    reasons: list[ReasonRead]
    user_feedback: int | None = None


class FeedbackPayload(BaseModel):
    value: int = Field(..., ge=-1, le=1)


class AdaptationInfo(BaseModel):
    weights: dict[str, float]
    feedback_count: int
