import { api } from "./client";
import type { HoroscopeResult, AffirmationResult, TarotResult, DiceResult } from "./types";

export async function getHoroscope(day: string): Promise<HoroscopeResult> {
  return api<HoroscopeResult>(`/entertainment/horoscope?day=${day}`);
}
export async function getAffirmation(day: string): Promise<AffirmationResult> {
  return api<AffirmationResult>(`/entertainment/affirmation?day=${day}`);
}
export async function drawTarot(): Promise<TarotResult> {
  return api<TarotResult>("/entertainment/tarot/draw", { method: "POST" });
}
export async function rollDice(): Promise<DiceResult> {
  return api<DiceResult>("/entertainment/dice/roll", { method: "POST" });
}