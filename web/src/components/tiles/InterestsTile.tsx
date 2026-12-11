import { useEffect, useState } from "react";
import { getProfile, updateInterests } from "../../api/profile";
import { ApiError } from "../../api/client";

const SUGGESTIONS = ["технологии", "кино", "спорт", "наука", "искусство", "игры", "путешествия"];

interface Props {
  onUpdate?: () => void;
}

export default function InterestsTile({ onUpdate }: Props) {
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProfile()
      .then((data) => setTags(data.interests || []))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Ошибка загрузки"))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpdate(nextTags: string[]) {
    setSaving(true);
    setError(null);
    const previousTags = tags;
    setTags(nextTags);

    try {
      await updateInterests(nextTags);
      onUpdate?.();
    } catch (err) {
      setTags(previousTags);
      setError(err instanceof ApiError ? err.message : "Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  }

  function handleRemove(tagToRemove: string) {
    handleUpdate(tags.filter((t) => t !== tagToRemove));
  }

  function handleSuggestion(tag: string) {
    if (!tags.includes(tag)) {
      handleUpdate([...tags, tag]);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 animate-pulse h-48" />
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-slate-800">Мои интересы</h2>
        {saving && <span className="text-xs text-indigo-500 animate-pulse">Сохранение...</span>}
      </div>

      {error && <div className="mb-4 text-red-600 text-sm">{error}</div>}

      <div className="flex flex-wrap gap-2 mb-4 flex-grow">
        {tags.length === 0 ? (
          <span className="text-slate-400 text-sm italic">
            Добавьте интересы для подбора новостей
          </span>
        ) : (
          tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-sm font-medium"
            >
              {tag}
              <button
                onClick={() => handleRemove(tag)}
                disabled={saving}
                className="text-indigo-400 hover:text-indigo-800 focus:outline-none"
                aria-label={`Удалить ${tag}`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))
        )}
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-2">Популярные темы:</div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.filter((s) => !tags.includes(s)).map((tag) => (
            <button
              key={tag}
              onClick={() => handleSuggestion(tag)}
              disabled={saving}
              className="text-xs px-2 py-1 rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 transition"
            >
              + {tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}