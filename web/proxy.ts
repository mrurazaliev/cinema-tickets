import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, tokenCookies, type TokenPair } from "@/shared/api/tokens";

const API = process.env.API_URL ?? "http://127.0.0.1:4000";

// Runs before every page: when the short access token is gone but the refresh token is still there,
// get a new pair from the API (like the task manager's axios interceptor, but on the server).
// Pages and server actions then read the new access token through cookies().
// The landing page (/) is for guests: a logged-in visitor goes straight to the showtimes.
// Done here, before the page starts streaming, so there's no flash of the landing page.
function landingRedirect(request: NextRequest) {
  if (request.nextUrl.pathname !== "/" || request.method !== "GET") return null;
  return NextResponse.redirect(new URL("/showtimes", request.url));
}

export async function proxy(request: NextRequest) {
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (request.cookies.has(ACCESS_COOKIE)) return landingRedirect(request) ?? NextResponse.next();
  if (!refresh) return NextResponse.next();

  const res = await fetch(`${API}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
    cache: "no-store",
  }).catch(() => null);

  // API down: leave the cookies alone and try again on the next page
  if (!res) return NextResponse.next();

  if (!res.ok) {
    // revoked or expired: the user is logged out
    request.cookies.delete(REFRESH_COOKIE);
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  const cookies = tokenCookies((await res.json()) as TokenPair);
  for (const c of cookies) request.cookies.set(c.name, c.value); // for this request
  const response = landingRedirect(request) ?? NextResponse.next({ request: { headers: request.headers } });
  for (const c of cookies) response.cookies.set(c); // for the browser
  return response;
}

export const config = {
  // pages and server actions only: skip Next's own files and images
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
