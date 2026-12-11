import { api, setToken } from "./client";
import type { TokenResponse, UserRead } from "./types";

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  birth_date?: string | null;
}

export async function register(payload: RegisterPayload): Promise<UserRead> {
  return api<UserRead>("/auth/register", { method: "POST", body: payload });
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  const form = new URLSearchParams();
  form.set("username", email);
  form.set("password", password);
  const res = await api<TokenResponse>("/auth/login", {
    method: "POST",
    body: form,
  });
  setToken(res.access_token);
  return res;
}

export async function me(): Promise<UserRead> {
  return api<UserRead>("/auth/me");
}

export function logout(): void {
  setToken(null);
}