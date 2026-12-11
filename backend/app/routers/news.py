import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_session
from app.models import AdaptationState, NewsFeedback, NewsItem, User, UserInterest
from app.schemas.news import AdaptationInfo, FeedbackPayload, ReasonRead, RefreshResponse, ScoredNewsRead
from app.services.adaptation import apply_feedback, build_initial_weights
from app.services.news_ingest import fetch_and_save_news
from app.services.news_scorer import score_news

router = APIRouter(prefix="/news", tags=["Новости"])


@router.post("/refresh", response_model=RefreshResponse)
async def refresh_news(
    session: AsyncSession = Depends(get_session),
):
    count, errors = await fetch_and_save_news(session)
    message = f"Успешно добавлено {count} новых новостей" if count > 0 else "Новых новостей не найдено"
    if errors:
        message += " (Некоторые источники недоступны)"
    return RefreshResponse(inserted=count, message=message, errors=errors)


@router.get("", response_model=list[ScoredNewsRead])
async def get_news(
    limit: int = 15,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
):
    interests_result = await session.execute(select(UserInterest).where(UserInterest.user_id == user.id))
    interests = list(interests_result.scalars().all())

    state = await session.get(AdaptationState, user.id)
    if not state:
        state = AdaptationState(user_id=user.id, interest_weights={})
        session.add(state)
        await session.commit()
        await session.refresh(state)

    weights = build_initial_weights(interests, state.interest_weights)

    news_result = await session.execute(select(NewsItem).order_by(NewsItem.published_at.desc()).limit(100))
    news_items = list(news_result.scalars().all())

    scored = score_news(news_items, weights)

    feedback_result = await session.execute(select(NewsFeedback).where(NewsFeedback.user_id == user.id))
    feedbacks = {fb.news_id: fb.value for fb in feedback_result.scalars().all()}

    response = []
    for s in scored[:limit]:
        response.append(
            ScoredNewsRead(
                id=s["item"].id,
                title=s["item"].title,
                url=s["item"].url,
                source=s["item"].source,
                summary=s["item"].summary,
                published_at=s["item"].published_at,
                categories=s["item"].categories,
                score=s["score"],
                reasons=[ReasonRead(**r) for r in s["reasons"]],
                user_feedback=feedbacks.get(s["item"].id),
            )
        )
    return response


@router.post("/{news_id}/feedback")
async def submit_feedback(
    news_id: uuid.UUID,
    payload: FeedbackPayload,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
):
    news = await session.get(NewsItem, news_id)
    if not news:
        raise HTTPException(404, detail={"error": {"code": "not_found", "message": "Новость не найдена"}})

    result = await session.execute(
        select(NewsFeedback).where(NewsFeedback.user_id == user.id, NewsFeedback.news_id == news_id)
    )
    existing = result.scalar_one_or_none()
    old_value = existing.value if existing else 0

    if existing:
        if payload.value == 0:
            await session.delete(existing)
        else:
            existing.value = payload.value
    elif payload.value != 0:
        session.add(NewsFeedback(user_id=user.id, news_id=news_id, value=payload.value))

    if old_value != payload.value:
        state = await session.get(AdaptationState, user.id)
        if not state:
            state = AdaptationState(user_id=user.id, interest_weights={}, feedback_count=0)
            session.add(state)
            await session.flush()

        interests_result = await session.execute(select(UserInterest).where(UserInterest.user_id == user.id))
        interests = list(interests_result.scalars().all())
        current_weights = build_initial_weights(interests, state.interest_weights)

        if old_value != 0:
            current_weights = apply_feedback(current_weights, news.categories, -old_value)
        if payload.value != 0:
            current_weights = apply_feedback(current_weights, news.categories, payload.value)

        state.interest_weights = current_weights
        if old_value == 0 and payload.value != 0:
            state.feedback_count += 1
        elif old_value != 0 and payload.value == 0:
            state.feedback_count = max(0, state.feedback_count - 1)

    await session.commit()
    return {"status": "ok"}


@router.get("/adaptation", response_model=AdaptationInfo)
async def get_adaptation(
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
):
    state = await session.get(AdaptationState, user.id)
    if not state:
        return AdaptationInfo(weights={}, feedback_count=0)
    return AdaptationInfo(weights=state.interest_weights, feedback_count=state.feedback_count)


@router.post("/adaptation/reset")
async def reset_adaptation(
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
):
    state = await session.get(AdaptationState, user.id)
    if state:
        state.interest_weights = {}
        state.feedback_count = 0

    await session.execute(delete(NewsFeedback).where(NewsFeedback.user_id == user.id))
    await session.commit()
    return {"status": "ok", "message": "Адаптация сброшена"}
