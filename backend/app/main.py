from fastapi import Depends, FastAPI, HTTPException, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.routers.auth import router as auth_router
from app.routers.habits import router as habits_router
from app.routers.profile import router as profile_router
from app.routers.news import router as news_router
from app.routers.entertainment import router as entertainment_router


app = FastAPI(
    title='Calendar & News API',
    version='0.1.0'
)


app.include_router(auth_router)
app.include_router(habits_router)
app.include_router(profile_router)
app.include_router(news_router)
app.include_router(entertainment_router)


@app.get('/health')
async def health() -> dict[str, str]:
    return {'status': 'ok'}


@app.get('/health/db')
async def health_db(
    session: AsyncSession = Depends(get_session),
) -> dict[str, str]:
    try:
        result = await session.execute(text('SELECT version()'))
        version = result.scalar_one()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={'error': {'code': 'db_unavailable', 'message': str(e)}}
        ) from e
    return {'status': 'ok', 'db_version': version}