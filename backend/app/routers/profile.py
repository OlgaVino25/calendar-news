from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_session
from app.models import User, UserInterest
from app.schemas.profile import InterestsUpdate, ProfileRead, ProfileUpdate
from app.services.zodiac import calculate_age, get_zodiac_sign

router = APIRouter(prefix='/profile', tags=['Профиль'])


async def _build_profile(user: User, session: AsyncSession) -> ProfileRead:
    result = await session.execute(
        select(UserInterest.tag).where(UserInterest.user_id == user.id)
    )
    tags = list(result.scalars().all())

    age = calculate_age(user.birth_date) if user.birth_date else None
    zodiac = get_zodiac_sign(user.birth_date) if user.birth_date else None

    return ProfileRead(
        id=user.id,
        email=user.email,
        name=user.name,
        birth_date=user.birth_date,
        created_at=user.created_at,
        age=age,
        zodiac=zodiac,
        interests=tags,
    )


@router.get('', response_model=ProfileRead)
async def get_profile(
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProfileRead:
    return await _build_profile(user, session)


@router.put('', response_model=ProfileRead)
async def update_profile(
    payload: ProfileUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProfileRead:
    if payload.name is not None:
        user.name = payload.name
    if payload.birth_date is not None:
        user.birth_date = payload.birth_date

    await session.commit()
    await session.refresh(user)
    return await _build_profile(user, session)


@router.put('/interests', response_model=ProfileRead)
async def update_interests(
    payload: InterestsUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProfileRead:
    await session.execute(delete(UserInterest).where(UserInterest.user_id == user.id))

    unique_tags = {tag.strip().lower() for tag in payload.tags if tag.strip()}
    for tag in unique_tags:
        session.add(UserInterest(user_id=user.id, tag=tag))

    await session.commit()
    return await _build_profile(user, session)