"use server";

import { revalidatePath } from "next/cache";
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
