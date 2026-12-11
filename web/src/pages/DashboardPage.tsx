import { useState } from "react";
import { useAuth } from "../state/auth";
import ProfileTile from "../components/tiles/ProfileTile";
import HabitsTile from "../components/tiles/HabitsTile";
import InterestsTile from "../components/tiles/InterestsTile";
import CalendarTile from "../components/tiles/CalendarTile";
import { getTodayString } from "../utils/date";
import NewsTile from "../components/tiles/NewsTile";
import EntertainmentTile from "../components/tiles/EntertainmentTile";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
              Привет, {user?.name}
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Вот твоя персональная страница
            </p>
          </div>
          <button
            onClick={logout}
            className="text-sm text-slate-500 hover:text-slate-900 transition"
          >
            Выйти
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ProfileTile />
          <HabitsTile selectedDate={selectedDate} />
          <InterestsTile onUpdate={() => setRefreshKey((k) => k + 1)} />
          <CalendarTile selectedDate={selectedDate} onSelectDate={setSelectedDate} />

          <div className="md:col-span-2 lg:col-span-2">
            <NewsTile refreshKey={refreshKey} />
          </div>

          <EntertainmentTile key={selectedDate} selectedDate={selectedDate} />
        </div>
      </div>
    </div>
  );
}