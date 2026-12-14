// Login cookies (httpOnly, so page scripts can't read them). Same pair as the task manager:
// access_token  = short JWT (15 min) sent to the API as "Authorization: Bearer ..."
// refresh_token = long JWT (7 days) used only to get a new pair from /auth/refresh (see proxy.ts)
export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";

export type TokenPair = { access_token: string; refresh_token: string; expires_in: number; refresh_expires_in: number };

const base = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

// the access cookie goes away 30 s before the JWT expires, so proxy.ts refreshes it in time
export function tokenCookies(pair: TokenPair) {
  return [
    { ...base, name: ACCESS_COOKIE, value: pair.access_token, maxAge: Math.max(10, pair.expires_in - 30) },
    { ...base, name: REFRESH_COOKIE, value: pair.refresh_token, maxAge: pair.refresh_expires_in },
  ];
}
