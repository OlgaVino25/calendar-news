from app.models import UserInterest

WEIGHT_STEP = 0.1
MIN_WEIGHT = 0.1
MAX_WEIGHT = 2.0
DEFAULT_WEIGHT = 1.0


def build_initial_weights(interests: list[UserInterest], saved_weights: dict[str, float]) -> dict[str, float]:
    """Собирает актуальный словарь весов: берет сохраненные, а для новых интересов ставит 1.0."""
    weights = {}
    for interest in interests:
        weights[interest.tag] = saved_weights.get(interest.tag, DEFAULT_WEIGHT)
    return weights


def apply_feedback(weights: dict[str, float], categories: list[str], value: int) -> dict[str, float]:
    """Меняет веса на основе лайка (+1) или дизлайка (-1)."""
    new_weights = weights.copy()

    for category in categories:
        if category in new_weights:
            current = new_weights[category]
            if value == 1:
                new_weights[category] = min(MAX_WEIGHT, current + WEIGHT_STEP)
            elif value == -1:
                new_weights[category] = max(MIN_WEIGHT, current - WEIGHT_STEP)

    return new_weights