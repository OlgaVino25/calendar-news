import { api } from "./client";
import type { ProfileRead } from "./types";

export async function getProfile(): Promise<ProfileRead> {
  return api<ProfileRead>("/profile");
}

export async function updateProfile(payload: {
  name?: string;
  birth_date?: string | null;
}): Promise<ProfileRead> {
  return api<ProfileRead>("/profile", { method: "PUT", body: payload });
}

export async function updateInterests(tags: string[]): Promise<ProfileRead> {
  return api<ProfileRead>("/profile/interests", { method: "PUT", body: { tags } });
}