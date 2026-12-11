import { useEffect, useState } from "react";
import { getHoroscope, getAffirmation, drawTarot, rollDice } from "../../api/entertainment";
import type { HoroscopeResult, AffirmationResult, TarotResult, DiceResult } from "../../api/types";
import { ApiError } from "../../api/client";

const ZODIAC_GENITIVE: Record<string, string> = {
  "Овен": "Овна",
  "Телец": "Тельца",
  "Близнецы": "Близнецов",
  "Рак": "Рака",
  "Лев": "Льва",
  "Дева": "Девы",
  "Весы": "Весов",
  "Скорпион": "Скорпиона",
  "Стрелец": "Стрельца",
  "Козерог": "Козерога",
  "Водолей": "Водолея",
  "Рыбы": "Рыб",
};

interface Props {
  selectedDate: string;
}

export default function EntertainmentTile({ selectedDate }: Props) {
  const [horoscope, setHoroscope] = useState<HoroscopeResult | null>(null);
  const [affirmation, setAffirmation] = useState<AffirmationResult | null>(null);
  const [tarot, setTarot] = useState<TarotResult | null>(null);
  const [dice, setDice] = useState<DiceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    Promise.all([getHoroscope(selectedDate), getAffirmation(selectedDate)])
      .then(([h, a]) => {
        if (!mounted) return;
        setHoroscope(h);
        setAffirmation(a);
      })
      .catch(() => {
        if (mounted) setError("Не удалось загрузить гороскоп");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedDate]);

  async function handleDrawTarot() {
    setError(null);
    try {
      setTarot(await drawTarot());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось вытянуть карту");
    }
  }

  async function handleRollDice() {
    setError(null);
    try {
      setDice(await rollDice());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось бросить кубик");
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 animate-pulse h-48" />
    );
  }

  const signGenitive = horoscope
    ? ZODIAC_GENITIVE[horoscope.sign] || horoscope.sign
    : "";

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 flex flex-col h-full">
      <h2 className="text-xl font-semibold text-slate-800 mb-4">Развлечения</h2>

      {error && (
        <div className="mb-3 rounded-lg bg-red-50 text-red-700 text-sm p-2 border border-red-200">
          {error}
        </div>
      )}

      <div className="space-y-4 flex-grow">
        {horoscope && (
          <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100">
            <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-1">
              Гороскоп для {signGenitive}
            </div>
            <p className="text-sm text-slate-700">{horoscope.text}</p>
          </div>
        )}

        {affirmation && (
          <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
            <div className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">
              Установка дня
            </div>
            <p className="text-sm text-slate-700 italic">"{affirmation.text}"</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="border border-slate-200 rounded-xl p-3 flex flex-col items-center text-center">
            <div className="text-2xl mb-1">🔮</div>
            {tarot ? (
              <div className="animate-in fade-in zoom-in duration-300">
                <div className="font-bold text-sm text-indigo-700">{tarot.card}</div>
                <div className="text-xs text-slate-500 mt-1 leading-tight">{tarot.meaning}</div>
                <button onClick={handleDrawTarot} className="text-xs text-indigo-600 hover:underline mt-2">Вытянуть снова</button>
              </div>
            ) : (
              <button
                onClick={handleDrawTarot}
                className="text-xs font-medium text-indigo-600 hover:underline mt-1"
              >
                Вытянуть карту
              </button>
            )}
          </div>

          <div className="border border-slate-200 rounded-xl p-3 flex flex-col items-center text-center justify-center">
            <div className="text-2xl mb-1">🎲</div>
            {dice ? (
              <div className="animate-in zoom-in duration-300 flex flex-col items-center">
                <div className="text-2xl font-black text-indigo-700">{dice.result}</div>
                <button onClick={handleRollDice} className="text-xs text-indigo-600 hover:underline mt-1">Бросить снова</button>
              </div>
            ) : (
              <button
                onClick={handleRollDice}
                className="text-xs font-medium text-indigo-600 hover:underline mt-1"
              >
                Бросить кубик
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 text-[10px] text-center text-slate-400">
        * Развлекательный контент. Не является предсказанием.
      </div>
    </div>
  );
}