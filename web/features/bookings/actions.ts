"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/shared/api/server";
import { getUser } from "@/features/auth/session";
import { guestTokenFor } from "@/shared/api/guest";

// account bookings by login; guest bookings by the token kept in this browser
export async function cancelBooking(formData: FormData) {
  const id = Number(formData.get("id"));
  const user = await getUser();
  const guestToken = user ? undefined : await guestTokenFor(id);
  await api(`/bookings/${id}`, { method: "DELETE", headers: guestToken ? { "X-Guest-Token": guestToken } : undefined });
  revalidatePath("/tickets");
  revalidatePath("/admin/bookings");
}
