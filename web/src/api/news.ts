import { api } from "./client";
import type { ScoredNewsRead, AdaptationInfo } from "./types";

export interface RefreshResponse {
  inserted: number;
  message: string;
  errors: string[];
}

export async function getNews(): Promise<ScoredNewsRead[]> {
  return api<ScoredNewsRead[]>("/news");
}

export async function submitFeedback(newsId: string, value: number): Promise<void> {
  return api<void>(`/news/${newsId}/feedback`, { method: "POST", body: { value } });
}

export async function getAdaptation(): Promise<AdaptationInfo> {
  return api<AdaptationInfo>("/news/adaptation");
}

export async function resetAdaptation(): Promise<void> {
  return api<void>("/news/adaptation/reset", { method: "POST" });
}

export async function refreshNews(): Promise<RefreshResponse> {
  return api<RefreshResponse>("/news/refresh", { method: "POST" });
}