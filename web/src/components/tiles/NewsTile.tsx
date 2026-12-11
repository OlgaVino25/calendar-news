import { useEffect, useState } from "react";
import {
  getNews,
  submitFeedback,
  getAdaptation,
  resetAdaptation,
  refreshNews,
} from "../../api/news";
import { ApiError } from "../../api/client";
import type { ScoredNewsRead, AdaptationInfo } from "../../api/types";

interface Props {
  refreshKey?: number;
}

export default function NewsTile({ refreshKey }: Props) {
  const [news, setNews] = useState<ScoredNewsRead[]>([]);
  const [adaptation, setAdaptation] = useState<AdaptationInfo | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function loadData() {
    try {
      const [newsData, adaptData] = await Promise.all([getNews(), getAdaptation()]);
      setNews(newsData);
      setAdaptation(adaptData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Ошибка загрузки новостей");
    } finally {
      setInitialLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;
    Promise.all([getNews(), getAdaptation()])
      .then(([newsData, adaptData]) => {
        if (!mounted) return;
        setNews(newsData);
        setAdaptation(adaptData);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof ApiError ? err.message : "Ошибка загрузки новостей");
      })
      .finally(() => {
        if (mounted) setInitialLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [refreshKey]);

  async function handleFeedback(id: string, currentValue: number | null, newValue: number) {
    const valueToSend = currentValue === newValue ? 0 : newValue;

    setNews((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, user_feedback: valueToSend === 0 ? null : valueToSend } : n
      )
    );

    try {
      await submitFeedback(id, valueToSend);
      const [newNews, newAdapt] = await Promise.all([getNews(), getAdaptation()]);
      setNews(newNews);
      setAdaptation(newAdapt);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось сохранить оценку");
      loadData();
    }
  }

  async function handleReset() {
    try {
      await resetAdaptation();
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось сбросить адаптацию");
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    setError(null);
    try {
      const res = await refreshNews();
      if (res.errors && res.errors.length > 0) {
        setError(`Источники недоступны: ${res.errors.join("; ")}`);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось обновить новости");
    } finally {
      setRefreshing(false);
    }
  }

  if (initialLoading && news.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 animate-pulse h-64" />
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-slate-800">Лента новостей</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-xs text-indigo-600 hover:underline disabled:opacity-50"
          >
            {refreshing ? "Обновление..." : "Обновить"}
          </button>
          {adaptation && adaptation.feedback_count > 0 && (
            <>
              <span className="text-xs text-slate-500">
                Адаптация: {adaptation.feedback_count} оценок
              </span>
              <button
                onClick={handleReset}
                className="text-xs text-red-500 hover:text-red-700 underline"
              >
                Сбросить
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="mb-4 text-red-600 text-sm">{error}</div>}

      <div className="space-y-4 overflow-y-auto pr-2 max-h-[500px] flex-grow">
        {news.length === 0 ? (
          <div className="text-slate-400 text-sm italic">Новостей пока нет.</div>
        ) : (
          news.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-white transition-colors"
            >
              <div className="flex justify-between items-start gap-4">
                <div>
                  <div className="text-xs text-slate-400 mb-1 flex gap-2">
                    <span>{item.source}</span>
                    <span>•</span>
                    <span>{new Date(item.published_at).toLocaleString("ru-RU")}</span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-slate-900 hover:text-indigo-600 transition"
                  >
                    {item.title}
                  </a>
                </div>

                <div className="flex flex-col gap-1 flex-shrink-0">
                  <button
                    onClick={() => handleFeedback(item.id, item.user_feedback, 1)}
                    className={`p-1.5 rounded-lg border transition ${item.user_feedback === 1
                        ? "bg-green-100 border-green-300 text-green-700"
                        : "border-slate-200 hover:bg-slate-100 grayscale opacity-50 hover:grayscale-0 hover:opacity-100"
                      }`}
                    title="Интересно"
                  >
                    👍
                  </button>
                  <button
                    onClick={() => handleFeedback(item.id, item.user_feedback, -1)}
                    className={`p-1.5 rounded-lg border transition ${item.user_feedback === -1
                        ? "bg-red-100 border-red-300 text-red-700"
                        : "border-slate-200 hover:bg-slate-100 grayscale opacity-50 hover:grayscale-0 hover:opacity-100"
                      }`}
                    title="Не интересно"
                  >
                    👎
                  </button>
                </div>
              </div>

              {item.reasons.length > 0 && (
                <div className="mt-3 text-xs flex flex-wrap gap-2 items-center">
                  <span className="text-slate-400">Выше, потому что вы интересуетесь:</span>
                  {item.reasons.map((r) => (
                    <span
                      key={r.tag}
                      className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-medium"
                    >
                      {r.tag} (вес {r.weight})
                    </span>
                  ))}
                </div>
              )}

              {item.categories.length > 0 && item.reasons.length === 0 && (
                <div className="mt-3 text-xs flex flex-wrap gap-2">
                  {item.categories.map((c) => (
                    <span key={c} className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-md">
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}