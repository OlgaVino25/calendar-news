import uuid
from datetime import date, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field


MIN_BIRTH_YEAR = 1900


def _validate_birth_date(value: date | None) -> date | None:
    if value is None:
        return value
    today = date.today()
    if value > today:
        raise ValueError('Дата рождения не может быть в будущем')
    if value.year < MIN_BIRTH_YEAR:
        raise ValueError('Дата рождения не может быть раньше 1900 года')
    return value


BirthDate = Annotated[date | None, AfterValidator(_validate_birth_date)]


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=100)
    birth_date: BirthDate = None


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    name: str
    birth_date: date | None
    created_at: datetime


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    birth_date: BirthDate = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'