import random
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_session
from app.models import User, EntertainmentDraw
from app.schemas.entertainment import HoroscopeResult, AffirmationResult, TarotResult, DiceResult
from app.services.entertainment import get_daily_horoscope, get_daily_affirmation, TAROT_DECK
from app.services.zodiac import get_zodiac_sign


router = APIRouter(prefix='/entertainment', tags=['Развлечения'])


@router.get('/horoscope', response_model=HoroscopeResult, summary='Гороскоп на день')
async def horoscope(
    day: date | None = None,
    user: User = Depends(get_current_user)
):
    if not user.birth_date:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"error": {"code": "no_birth_date", "message": "Укажите дату рождения"}})
    target_day = day or date.today()
    sign = get_zodiac_sign(user.birth_date)
    text = get_daily_horoscope(sign, target_day)
    return HoroscopeResult(
        sign=sign,
        date=target_day,
        text=text
    )


@router.get('/affirmation', response_model=AffirmationResult, summary='Установка на день')
async def affirmation(
    day: date | None = None
):
    target_day = day or date.today()
    text = get_daily_affirmation(target_day)
    return AffirmationResult(
        date=target_day,
        text=text
    )


@router.post('/tarot/draw', response_model=TarotResult, summary='Вытянуть карту Таро')
async def draw_tarot(
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user)
):
    card = random.choice(TAROT_DECK)
    draw = EntertainmentDraw(user_id=user.id, kind='tarot', payload=card)
    session.add(draw)
    await session.commit()
    await session.refresh(draw)
    return TarotResult(
        id=draw.id,
        card=card['name'],
        meaning=card['meaning']
    )


@router.post('/dice/roll', response_model=DiceResult, summary='Бросить кубик')
async def roll_dice(
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user)
):
    result = random.randint(1, 6)
    draw = EntertainmentDraw(user_id=user.id, kind='dice', payload={'result': result})
    session.add(draw)
    await session.commit()
    await session.refresh(draw)
    return DiceResult(
        id=draw.id,
        result=result
    )