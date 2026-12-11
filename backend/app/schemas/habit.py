import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    color: str = Field(default='#6366f1', max_length=20)


class HabitUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    color: str | None = Field(default=None, max_length=20)


class HabitRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    color: str
    created_at: datetime
    archived_at: datetime | None


class HabitLogUpsert(BaseModel):
    completed: bool


class HabitLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    habit_id: uuid.UUID
    date: date
    completed: bool
