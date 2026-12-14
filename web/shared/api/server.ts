import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "./tokens";

const API = process.env.API_URL ?? "http://127.0.0.1:4000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// The free API server sleeps when nobody uses it and takes up to a minute to wake up.
// While it wakes, Render answers 502/503 with an HTML page (not JSON), or the connection fails.
const WAKING = new Set([502, 503, 504]);
const TIMEOUT_MS = 55_000;

function send(path: string, init: RequestInit) {
  return fetch(`${API}${path}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
}

// Server-only fetch to our Node API. Sends the access token (JWT) from the cookie.
// A sleeping API gets two more tries (it is usually up within seconds after the first knock).
export async function api<T>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const request: RequestInit = {
    method: init.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  };

  // GET is safe to repeat. A change (POST, PUT...) is repeated only on 502/503: Render answered for the
  // sleeping app, so the request never reached our code (a timeout might have, so no retry then).
  const safe = request.method === "GET";
  let res: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1500 * attempt));
    res = await send(path, request).catch(() => null);
    if (res ? !WAKING.has(res.status) || (!safe && res.status === 504) : !safe) break;
  }
  if (!res || WAKING.has(res.status)) throw new ApiError(503, "Server is starting up, try again in a few seconds");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message ?? "Error");
  return data as T;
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
