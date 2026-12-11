from typing import TypedDict
from app.models.news import NewsItem

class Reason(TypedDict):
    tag: str
    weight: float
    contribution: float

class ScoredNews(TypedDict):
    item: NewsItem
    score: float
    reasons: list[Reason]


def score_news(items: list[NewsItem], weights: dict[str, float]) -> list[ScoredNews]:
    """Ранжирует новости по весам интересов.
    Возвращает список словарей с самой новостью, её баллом и причинами.
    """
    scored_items: list[ScoredNews] = []

    for item in items:
        score = 0.0
        reasons: list[Reason] = []

        for category in item.categories:
            if category in weights:
                weight = weights[category]
                score += weight
                reasons.append({
                    'tag': category,
                    'weight': round(weight, 2),
                    'contribution': round(weight, 2)
                })

        reasons.sort(key=lambda x: x['contribution'], reverse=True)

        scored_items.append({
            'item': item,
            'score': round(score, 2),
            'reasons': reasons[:3]
        })

    scored_items.sort(key=lambda x: (x['score'], x['item'].published_at), reverse=True)
    return scored_items