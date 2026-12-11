import logging
from datetime import datetime, timezone

import feedparser
import httpx
import re
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.news import NewsItem

logger = logging.getLogger(__name__)

RSS_FEEDS = [
    {'url': 'https://lenta.ru/rss/news', 'source': 'Lenta.ru'},
    {'url': 'https://habr.com/ru/rss/news/?fl=ru', 'source': 'Habr'},
]

KEYWORD_PATTERNS = {
    'технологии': [
        r'технолог', r'смартфон', r'\bapple\b', r'\bgoogle\b',
        r'нейросет', r'искусственн\w* интеллект',
    ],
    'кино': [
        r'кино', r'фильм', r'сериал', r'\bакт[её]р', r'режисс[её]р', r'премьер',
    ],
    'спорт': [
        r'спорт', r'футбол', r'хоккей', r'олимпиад', r'\bматч', r'чемпионат',
    ],
    'наука': [
        r'\bнаук[аиуе]', r'исследован', r'космос', r'уч[её]ны', r'открыти',
    ],
    'искусство': [
        r'искусств(?!енн)', r'выставк', r'музе', r'картин', r'художник',
    ],
    'игры': [
        r'игр(?!ашк)', r'гейм', r'\bplaystation\b', r'\bxbox\b', r'\bsteam\b', r'киберспорт',
    ],
    'путешествия': [
        r'путешеств', r'туризм', r'\bотдых', r'\bвиз[аыу]', r'курорт',
    ],
}


def extract_categories(text: str) -> list[str]:
    text_lower = text.lower()
    categories = set()
    for category, patterns in KEYWORD_PATTERNS.items():
        if any(re.search(pattern, text_lower) for pattern in patterns):
            categories.add(category)
    return list(categories)


async def fetch_and_save_news(session: AsyncSession) -> tuple[int, list[str]]:
    inserted_count = 0
    errors = []

    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
        for feed_info in RSS_FEEDS:
            try:
                response = await client.get(feed_info['url'])
                response.raise_for_status()

                feed = feedparser.parse(response.content)

                for entry in feed.entries[:30]:
                    url = entry.get('link')
                    if not url:
                        continue

                    existing = await session.execute(select(NewsItem.id).where(NewsItem.url == url))
                    if existing.scalar_one_or_none():
                        continue

                    title = entry.get('title', 'Без названия')
                    summary = entry.get('summary', '')

                    categories = extract_categories(f'{title} {summary}')

                    published_at = datetime.now(timezone.utc)
                    if hasattr(entry, 'published_parsed') and entry.published_parsed:
                        published_at = datetime(*entry.published_parsed[:6], tzinfo=timezone.utc)

                    news = NewsItem(
                        title=title,
                        url=url,
                        source=feed_info['source'],
                        summary=summary[:500] if summary else None,
                        published_at=published_at,
                        categories=categories,
                    )
                    session.add(news)
                    inserted_count += 1

            except Exception as e:
                logger.error(f"Ошибка при загрузке {feed_info['url']}: {repr(e)}")
                errors.append(f"{feed_info['source']}: {repr(e)}")
                continue

    await session.commit()
    return inserted_count, errors
