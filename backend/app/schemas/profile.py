from pydantic import BaseModel, Field, field_validator

from app.schemas.user import BirthDate, UserRead

ALLOWED_INTERESTS = {
    "технологии",
    "кино",
    "спорт",
    "наука",
    "искусство",
    "игры",
    "путешествия",
}


class InterestsUpdate(BaseModel):
    tags: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("tags")
    @classmethod
    def validate_tags(cls, tags: list[str]) -> list[str]:
        normalized = {tag.strip().lower() for tag in tags if tag.strip()}
        unknown = normalized - ALLOWED_INTERESTS
        if unknown:
            raise ValueError("unknown interests: " + ", ".join(sorted(unknown)))
        return list(normalized)


class ProfileRead(UserRead):
    age: int | None = None
    zodiac: str | None = None
    interests: list[str] = []


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    birth_date: BirthDate = None
