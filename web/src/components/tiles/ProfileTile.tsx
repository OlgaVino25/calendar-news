import { useEffect, useState, type FormEvent } from "react";
import { getProfile, updateProfile } from "../../api/profile";
import { ApiError } from "../../api/client";
import type { ProfileRead } from "../../api/types";

export default function ProfileTile() {
  const [profile, setProfile] = useState<ProfileRead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");

  useEffect(() => {
    getProfile()
      .then((data) => {
        setProfile(data);
        setName(data.name);
        setBirthDate(data.birth_date || "");
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Ошибка загрузки"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const updated = await updateProfile({
        name,
        birth_date: birthDate || null,
      });
      setProfile(updated);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось сохранить");
    }
  }

  if (loading) return <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 animate-pulse h-48" />;

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
        <h2 className="text-xl font-semibold text-slate-800">Профиль</h2>
        {!isEditing && (
          <button onClick={() => setIsEditing(true)} className="text-sm text-indigo-600 hover:underline">
            Изменить
          </button>
        )}
      </div>

      {error && <div className="mb-4 text-red-600 text-sm">{error}</div>}

      {isEditing ? (
        <form onSubmit={handleSave} className="space-y-3 flex-grow">
          <div>
            <label className="block text-sm text-slate-500 mb-1">Имя</label>
            <input
              type="text" required value={name} onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-500 mb-1">Дата рождения</label>
            <input
              type="date" max={new Date().toLocaleDateString('sv-SE')} value={birthDate} onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="bg-indigo-600 text-white rounded-lg px-4 py-1.5 text-sm font-medium hover:bg-indigo-700">
              Сохранить
            </button>
            <button type="button" onClick={() => setIsEditing(false)} className="text-slate-500 text-sm px-4 py-1.5 hover:text-slate-800">
              Отмена
            </button>
          </div>
        </form>
      ) : (
        <div className="flex-grow">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xl font-bold uppercase">
              {profile?.name.charAt(0)}
            </div>
            <div>
              <div className="font-medium text-slate-900">{profile?.name}</div>
              <div className="text-sm text-slate-500">{profile?.email}</div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">Дата рождения:</dt>
            <dd className="text-slate-900">{profile?.birth_date || "Не указана"}</dd>

            <dt className="text-slate-500">Возраст:</dt>
            <dd className="text-slate-900">{profile?.age !== null ? `${profile?.age} лет` : "—"}</dd>

            <dt className="text-slate-500">Знак зодиака:</dt>
            <dd className="text-slate-900">{profile?.zodiac || "—"}</dd>
          </dl>
        </div>
      )}
    </div>
  );
}