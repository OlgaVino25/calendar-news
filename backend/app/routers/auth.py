from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


from app.core.deps import get_current_user
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.db.session import get_session
from app.models import User
from app.schemas.user import TokenResponse, UserRead, UserRegister


router = APIRouter(
    prefix='/auth',
    tags=['Авторизация']
)


@router.post('/register', response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register(
    payload: UserRegister,
    session: AsyncSession = Depends(get_session),
) -> User:
    existing = await session.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={'error': {'code': 'email_taken', 'message': 'Email already registered'}},
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        name=payload.name,
        birth_date=payload.birth_date,
    )

    session.add(user)
    await session.commit()
    await session.refresh(user)
    return user


@router.post('/login', response_model=TokenResponse)
async def login(
    form: OAuth2PasswordRequestForm = Depends(),
    session: AsyncSession = Depends(get_session),
) -> TokenResponse:
    result = await session.execute(select(User).where(User.email == form.username))
    user = result.scalar_one_or_none()
    if user is None or user.password_hash is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={'error': {'code': 'invalid_credentials', 'message': 'Bad email or password'}},
            headers={'WWW-Authenticate': 'Bearer'},
        )
    if not verify_password(form.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={'error': {'code': 'invalid_credentials', 'message': 'Bad email or password'}},
            headers={'WWW-Authenticate': 'Bearer'},
        )
    return TokenResponse(access_token=create_access_token(user.id))


@router.get('/me', response_model=UserRead)
async def me(user: User = Depends(get_current_user)) -> User:
    return user