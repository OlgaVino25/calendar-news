import { useMemo, useState } from "react";
import { getTodayString } from "../../utils/date";

interface Props {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export default function CalendarTile({ selectedDate, onSelectDate }: Props) {
  const [viewDate, setViewDate] = useState(() => new Date());
  const calendarData = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < startOffset; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, dateStr });
    }
    return { days, monthName: viewDate.toLocaleString('ru-RU', { month: 'long', year: 'numeric' }) };
  }, [viewDate]);

  const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const todayStr = getTodayString();
  const today = new Date();
  const isCurrentMonth = viewDate.getFullYear() === today.getFullYear() && viewDate.getMonth() === today.getMonth();

  function changeMonth(offset: number) {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <button type="button" onClick={() => changeMonth(-1)} className="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Предыдущий месяц">‹</button>
        <h2 className="text-xl font-semibold text-slate-800 capitalize">
          {calendarData.monthName}
        </h2>
        <button type="button" onClick={() => changeMonth(1)} disabled={isCurrentMonth} className="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30" aria-label="Следующий месяц">›</button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-xs font-medium text-slate-400">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 flex-grow">
        {calendarData.days.map((item, idx) => {
          if (!item) return <div key={`empty-${idx}`} />;

          const isToday = item.dateStr === todayStr;
          const isSelected = item.dateStr === selectedDate;
          const isFuture = item.dateStr > todayStr;

          return (
            <button
              key={item.dateStr}
              onClick={() => onSelectDate(item.dateStr)}
              disabled={isFuture}
              aria-label={item.dateStr}
              className={`
                aspect-square flex items-center justify-center rounded-lg text-sm transition disabled:cursor-not-allowed disabled:text-slate-300
                ${isSelected ? "bg-indigo-600 text-white shadow-md" : "hover:bg-slate-100 text-slate-700"}
                ${isToday && !isSelected ? "ring-1 ring-indigo-300 font-bold text-indigo-600" : ""}
              `}
            >
              {item.day}
            </button>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500 text-center">
        Выбрано: <span className="font-medium text-slate-800">{selectedDate}</span>
      </div>
    </div>
  );
}