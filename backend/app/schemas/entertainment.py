from datetime import date
from pydantic import BaseModel, ConfigDict
import uuid


class HoroscopeResult(BaseModel):
    sign: str
    date: date
    text: str
    disclaimer: str = 'Развлекательный контент'


class AffirmationResult(BaseModel):
    date: date
    text: str
    disclaimer: str = 'Развлекательный контент'


class TarotResult(BaseModel):
    id: uuid.UUID
    card: str
    meaning: str
    disclaimer: str = 'Развлекательный контент'


class DiceResult(BaseModel):
    id: uuid.UUID
    result: int
