"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/shared/api/server";
import { getUser } from "@/features/auth/session";
import { guestTokenFor, rememberGuestBooking } from "@/shared/api/guest";
import type { Booking } from "@/shared/api/types";

export type PayState = { error: string | null };

// Demo payment: checks the form looks right, then books. No money is charged and card numbers are not sent or saved.
// "Reserve, pay later" sends intent=reserve: the booking is kept unpaid. With bookingId it pays an existing reservation.
export async function payAndBook(_prev: PayState, form: FormData): Promise<PayState> {
  const sessionId = Number(form.get("sessionId"));
  const bookingId = Number(form.get("bookingId")) || 0;
  const seats = String(form.get("seats") ?? "").split(",").filter(Boolean);
  const reserve = form.get("intent") === "reserve";
  const payment = reserve ? "" : String(form.get("payment") ?? "");
  const get = (name: string) => String(form.get(name) ?? "").replace(/\s/g, "");

  if (!reserve && payment === "card") {
    if (!/^\d{16}$/.test(get("cardNumber"))) return { error: "cardNumber" };
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(get("expiry"))) return { error: "expiry" };
    if (!/^\d{3}$/.test(get("cvc"))) return { error: "cvc" };
  }
  if (!reserve && (payment === "alif" || payment === "dc") && !/^(\+?992)?\d{9}$/.test(get("phone"))) return { error: "phone" };
  // name + phone of the person who comes (new bookings only; a reservation already has them)
  const name = String(form.get("name") ?? "").trim();
  const contactPhone = get("contactPhone").replace(/[()-]/g, "");
  if (!bookingId && name.length < 2) return { error: "name" };
  if (!bookingId && !/^(\+?992)?\d{9}$|^\+\d{9,15}$/.test(contactPhone)) return { error: "phone" };

  try {
    // no login = guest booking: the API returns a token that we keep in this browser's cookie
    const guest = !(await getUser());
    if (bookingId) {
      const guestToken = guest ? await guestTokenFor(bookingId) : undefined;
      await api(`/bookings/${bookingId}/pay`, { method: "POST", body: { payment, guestToken } });
    } else {
      const booking = await api<Booking>("/bookings", { method: "POST", body: { sessionId, seats, payment, name, phone: contactPhone } });
      if (booking.guestToken) await rememberGuestBooking(booking.guestToken);
    }
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  revalidatePath(`/booking/${sessionId}`);
  revalidatePath("/tickets");
  redirect(reserve ? "/tickets?reserved=1" : "/tickets?booked=1");
}
