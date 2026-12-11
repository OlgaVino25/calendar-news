import { useEffect, useState, type FormEvent } from "react";
import { listHabits, createHabit, upsertLog, listLogs } from "../../api/habits";
import { ApiError } from "../../api/client";
import type { HabitRead } from "../../api/types";
import { getTodayString } from "../../utils/date";

interface Props {
  selectedDate: string;
}

export default function HabitsTile({ selectedDate }: Props) {
  const [habits, setHabits] = useState<HabitRead[]>([]);
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});
  const [historyMap, setHistoryMap] = useState<Record<string, Record<string, boolean>>>({});
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const isToday = selectedDate === getTodayString();

  useEffect(() => {
    let mounted = true;
    const end = new Date(`${selectedDate}T12:00:00`);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    const toDateString = (value: Date) => {
      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, "0");
      const day = String(value.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };
    const historyFrom = toDateString(start);
    const historyTo = toDateString(end);

    Promise.all([listHabits(), listLogs(selectedDate, selectedDate), listLogs(historyFrom, historyTo)])
      .then(([habitsData, logsData, historyLogs]) => {
        if (!mounted) return;
        setHabits(habitsData);
        const map: Record<string, boolean> = {};
        logsData.forEach((log) => {
          map[log.habit_id] = log.completed;
        });
        setCompletedMap(map);
        const history: Record<string, Record<string, boolean>> = {};
        historyLogs.forEach((log) => {
          history[log.habit_id] ||= {};
          history[log.habit_id][log.date] = log.completed;
        });
        setHistoryMap(history);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof ApiError ? err.message : "Ошибка загрузки");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedDate]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const newHabit = await createHabit({ name: newName.trim() });
      setHabits((prev) => [...prev, newHabit]);
      setNewName("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось создать привычку");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(habitId: string) {
    const currentStatus = completedMap[habitId] || false;
    const nextStatus = !currentStatus;

    setCompletedMap((prev) => ({ ...prev, [habitId]: nextStatus }));

    try {
      await upsertLog(habitId, selectedDate, nextStatus);
    } catch (err) {
      setCompletedMap((prev) => ({ ...prev, [habitId]: currentStatus }));
      setError(err instanceof ApiError ? err.message : "Не удалось сохранить отметку");
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 flex flex-col h-full border border-slate-100 transition-opacity">
      <h2 className="text-xl font-semibold text-slate-800 mb-1">
        Привычки {isToday ? "на сегодня" : "на выбранный день"}
      </h2>
      <div className="text-xs text-slate-400 mb-4">{selectedDate}</div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 text-red-700 text-sm p-2 border border-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-slate-400 text-sm animate-pulse flex-grow">Загрузка...</div>
      ) : habits.length === 0 ? (
        <div className="text-slate-400 text-sm italic flex-grow">Пока нет привычек.</div>
      ) : (
        <ul className="space-y-3 flex-grow">
          {habits.map((habit) => {
            const isDone = completedMap[habit.id] || false;
            return (
              <li key={habit.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggle(habit.id)}
                    className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${isDone
                        ? "bg-indigo-500 border-indigo-500 text-white"
                        : "border-slate-300 hover:border-indigo-400"
                      }`}
                  >
                    {isDone && (
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                  <span
                    className={`text-sm ${isDone ? "text-slate-400 line-through" : "text-slate-700"}`}
                  >
                    {habit.name}
                  </span>
                </div>
                <div className="flex gap-1" title="История за последние 7 дней относительно выбранного дня">
                  {Array.from({ length: 7 }, (_, index) => {
                    const date = new Date(`${selectedDate}T12:00:00`);
                    date.setDate(date.getDate() - (6 - index));
                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, "0");
                    const day = String(date.getDate()).padStart(2, "0");
                    const dateKey = `${year}-${month}-${day}`;
                    const done = historyMap[habit.id]?.[dateKey] === true;
                    return (
                      <span
                        key={dateKey}
                        className={`w-2 h-2 rounded-full ${done ? "bg-emerald-500" : "bg-slate-200"}`}
                        title={`${dateKey}: ${done ? "выполнено" : "не выполнено"}`}
                      />
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleCreate} className="mt-6 flex gap-2">
        <input
          type="text"
          placeholder="Новая привычка..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          disabled={creating}
          className="flex-grow rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={creating || !newName.trim()}
          className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          +
        </button>
      </form>
    </div>
  );
}