import { cookies } from "next/headers";
import { api } from "./server";
import type { Booking } from "./types";

// Guest bookings (no account): the API gives each one a secret token. We keep the tokens in an
// httpOnly cookie, so this browser can see, pay and cancel its own bookings later in My Tickets.
const COOKIE = "guest_bookings";
const MAX = 30;

export async function guestTokens(): Promise<string[]> {
  return ((await cookies()).get(COOKIE)?.value ?? "").split(",").filter((x) => /^[a-f0-9]{48}$/.test(x));
}

// call from a server action only (cookies can't be set while rendering a page)
export async function rememberGuestBooking(token: string) {
  const tokens = [token, ...(await guestTokens()).filter((x) => x !== token)].slice(0, MAX);
  (await cookies()).set(COOKIE, tokens.join(","), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
}

export async function guestBookings(): Promise<Booking[]> {
  const tokens = await guestTokens();
  return tokens.length ? api<Booking[]>(`/bookings/guest?tokens=${tokens.join(",")}`) : [];
}

// the token of one of this browser's guest bookings (to pay or cancel it)
export async function guestTokenFor(bookingId: number) {
  return (await guestBookings()).find((b) => b.id === bookingId)?.guestToken;
}
