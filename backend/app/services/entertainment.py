import random
import hashlib
from datetime import date

TAROT_DECK = [
    {"name": "Шут", "meaning": "Новые начинания, спонтанность, вера в себя."},
    {"name": "Маг", "meaning": "Сила воли, проявление, мастерство."},
    {"name": "Жрица", "meaning": "Интуиция, подсознание, тайна."},
    {"name": "Императрица", "meaning": "Плодородие, забота, изобилие."},
    {"name": "Император", "meaning": "Структура, власть, авторитет."},
    {"name": "Влюбленные", "meaning": "Выбор, союз, гармония."},
]

HOROSCOPES = [
    "Сегодня отличный день для новых начинаний и смелых идей.",
    "Уделите время отдыху и восстановлению сил. Не перегружайте себя.",
    "Звезды советуют быть внимательнее к деталям в общении с близкими.",
    "Хороший день для планирования будущего и финансовых решений.",
    "Ваша энергия на высоте. Используйте этот день для активных действий.",
]

AFFIRMATIONS = [
    "Я способен на большее, чем думаю.",
    "Каждый день я становлюсь лучше.",
    "Я выбираю спокойствие и гармонию.",
    "Мои мысли создают мою реальность.",
    "Я открыт для новых возможностей.",
]

def get_daily_horoscope(sign: str, day: date) -> str:
    seed = int(hashlib.md5(f"{sign}-{day}".encode()).hexdigest(), 16)
    return HOROSCOPES[seed % len(HOROSCOPES)]

def get_daily_affirmation(day: date) -> str:
    seed = int(hashlib.md5(f"affirmation-{day}".encode()).hexdigest(), 16)
    return AFFIRMATIONS[seed % len(AFFIRMATIONS)]