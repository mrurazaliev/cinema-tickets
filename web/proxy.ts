import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, tokenCookies, type TokenPair } from "@/shared/api/tokens";

const API = process.env.API_URL ?? "http://127.0.0.1:4000";

// Runs before every page: when the short access token is gone but the refresh token is still there,
// get a new pair from the API (like the task manager's axios interceptor, but on the server).
// Pages and server actions then read the new access token through cookies().
// The access JWT's expiry time, read without checking the signature (the API checks that).
// A cookie can outlive its token (a clock that's off), and then the page would act logged out.
function expired(token: string) {
  try {
    const { exp } = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof exp === "number" && exp * 1000 < Date.now() + 10_000;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access && !expired(access)) return NextResponse.next();
  if (!refresh) return NextResponse.next();

  const res = await fetch(`${API}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
    cache: "no-store",
    signal: AbortSignal.timeout(55_000), // the free API may need up to a minute to wake up
  }).catch(() => null);

  // API asleep or down (no answer, 502/503 page...): keep the cookies, try again on the next page.
  // Only a 401 from our API means the refresh token is really dead.
  if (!res || (res.status !== 401 && !res.ok)) return NextResponse.next();

  if (res.status === 401) {
    // revoked or expired: the user is logged out
    request.cookies.delete(REFRESH_COOKIE);
    request.cookies.delete(ACCESS_COOKIE);
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.delete(REFRESH_COOKIE);
    response.cookies.delete(ACCESS_COOKIE);
    return response;
  }

  const pair = (await res.json().catch(() => null)) as TokenPair | null;
  if (!pair?.access_token) return NextResponse.next();
  const cookies = tokenCookies(pair);
  for (const c of cookies) request.cookies.set(c.name, c.value); // for this request
  const response = NextResponse.next({ request: { headers: request.headers } });
  for (const c of cookies) response.cookies.set(c); // for the browser
  return response;
}

export const config = {
  // pages and server actions only: skip Next's own files and images
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
