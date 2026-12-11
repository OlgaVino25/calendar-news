const TOKEN_KEY = "calendar_news_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown };

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  // Если тело — не FormData и не URLSearchParams, ставим JSON.
  if (options.body !== undefined && !(options.body instanceof FormData) && !(options.body instanceof URLSearchParams)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
    body:
      options.body instanceof FormData || options.body instanceof URLSearchParams
        ? (options.body as BodyInit)
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    let code = "unknown";
    let message = `HTTP ${res.status}`;

    if (data?.detail) {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (data.detail.error) {
        code = data.detail.error.code;
        message = data.detail.error.message;
      } else if (Array.isArray(data.detail)) {
        code = "validation";
        message = data.detail
          .map((e: { msg?: string }) => {
            let msg = e.msg || "Ошибка валидации";
            if (msg.startsWith("Value error, ")) {
              msg = msg.replace("Value error, ", "");
            }
            return msg;
          })
          .join("; ");
      }
    }
    throw new ApiError(res.status, code, message);
  }

  return data as T;
}