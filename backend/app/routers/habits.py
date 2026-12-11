import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_session
from app.models import Habit, HabitLog, User
from app.schemas.habit import (
    HabitCreate,
    HabitLogRead,
    HabitLogUpsert,
    HabitRead,
    HabitUpdate,
)

router = APIRouter(
    prefix="/habits",
    tags=["Привычки"],
)


async def _get_owned_habit(session: AsyncSession, habit_id: uuid.UUID, user_id: uuid.UUID) -> Habit:
    result = await session.execute(select(Habit).where(Habit.id == habit_id, Habit.user_id == user_id))
    habit = result.scalar_one_or_none()
    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "habit_not_found", "message": "Not found"}},
        )
    return habit


@router.get("", response_model=list[HabitRead])
async def list_habits(
    include_archived: bool = False,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Habit]:
    stmt = select(Habit).where(Habit.user_id == user.id)
    if not include_archived:
        stmt = stmt.where(Habit.archived_at.is_(None))
    stmt = stmt.order_by(Habit.created_at)
    result = await session.execute(stmt)
    return list(result.scalars().all())


@router.post("", response_model=HabitRead, status_code=status.HTTP_201_CREATED)
async def create_habit(
    payload: HabitCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Habit:
    habit = Habit(user_id=user.id, **payload.model_dump())
    session.add(habit)
    await session.commit()
    await session.refresh(habit)
    return habit


@router.patch("/{habit_id}", response_model=HabitRead)
async def update_habit(
    habit_id: uuid.UUID,
    payload: HabitUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Habit:
    habit = await _get_owned_habit(session, habit_id, user.id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(habit, key, value)
    await session.commit()
    await session.refresh(habit)
    return habit


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def archive_habit(
    habit_id: uuid.UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    habit = await _get_owned_habit(session, habit_id, user.id)
    habit.archived_at = datetime.now(timezone.utc)
    await session.commit()


@router.get("/logs", response_model=list[HabitLogRead])
async def list_logs(
    date_from: date = Query(alias="from"),
    date_to: date = Query(alias="to"),
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[HabitLog]:
    stmt = (
        select(HabitLog)
        .join(Habit, Habit.id == HabitLog.habit_id)
        .where(
            Habit.user_id == user.id,
            HabitLog.date >= date_from,
            HabitLog.date <= date_to,
        )
    )
    result = await session.execute(stmt)
    return list(result.scalars().all())


@router.put("/{habit_id}/logs/{log_date}", response_model=HabitLogRead)
async def upsert_log(
    habit_id: uuid.UUID,
    log_date: date,
    payload: HabitLogUpsert,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> HabitLog:
    await _get_owned_habit(session, habit_id, user.id)
    if log_date > date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"error": {"code": "future_habit_date", "message": "Нельзя отмечать привычку на будущую дату"}},
        )
    result = await session.execute(
        select(HabitLog).where(
            HabitLog.habit_id == habit_id,
            HabitLog.date == log_date,
        )
    )
    log = result.scalar_one_or_none()
    if log is None:
        log = HabitLog(habit_id=habit_id, date=log_date, completed=payload.completed)
        session.add(log)
    else:
        log.completed = payload.completed
    await session.commit()
    await session.refresh(log)
    return log
