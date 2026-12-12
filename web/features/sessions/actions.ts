"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/shared/api/server";

export async function bookTicket(sessionId: number, seats: string[]) {
  try {
    await api("/bookings", { method: "POST", body: { sessionId, seats } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath("/my-tickets");
  return { error: null };
}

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

  try {
    if (bookingId) await api(`/bookings/${bookingId}/pay`, { method: "POST", body: { payment } });
    else await api("/bookings", { method: "POST", body: { sessionId, seats, payment } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath("/my-tickets");
  redirect(reserve ? "/my-tickets?reserved=1" : "/my-tickets?booked=1");
}
