import { api } from "./client";
import type { HabitLogRead, HabitRead } from "./types";

export interface HabitCreatePayload {
  name: string;
  description?: string | null;
  color?: string;
}

export async function listHabits(includeArchived = false): Promise<HabitRead[]> {
  const q = includeArchived ? "?include_archived=true" : "";
  return api<HabitRead[]>(`/habits${q}`);
}

export async function createHabit(payload: HabitCreatePayload): Promise<HabitRead> {
  return api<HabitRead>("/habits", { method: "POST", body: payload });
}

export async function updateHabit(id: string, payload: Partial<HabitCreatePayload>): Promise<HabitRead> {
  return api<HabitRead>(`/habits/${id}`, { method: "PATCH", body: payload });
}

export async function archiveHabit(id: string): Promise<void> {
  return api<void>(`/habits/${id}`, { method: "DELETE" });
}

export async function listLogs(from: string, to: string): Promise<HabitLogRead[]> {
  return api<HabitLogRead[]>(`/habits/logs?from=${from}&to=${to}`);
}

export async function upsertLog(habitId: string, date: string, completed: boolean): Promise<HabitLogRead> {
  return api<HabitLogRead>(`/habits/${habitId}/logs/${date}`, {
    method: "PUT",
    body: { completed },
  });
}