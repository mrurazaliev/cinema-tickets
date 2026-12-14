import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "./tokens";

const API = process.env.API_URL ?? "http://127.0.0.1:4000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Server-only fetch to our Node API. Sends the access token (JWT) from the cookie.
export async function api<T>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;

  const res = await fetch(`${API}${path}`, {
    method: init.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, data.message ?? "Error");
  return data;
}

// Same as api(), but returns null on 404 so the page can call notFound()
export async function apiOrNull<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
