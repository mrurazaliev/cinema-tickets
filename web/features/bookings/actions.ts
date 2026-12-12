"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/shared/api/server";

export async function cancelBooking(formData: FormData) {
  await api(`/bookings/${formData.get("id")}`, { method: "DELETE" });
  revalidatePath("/my-tickets");
  revalidatePath("/admin/bookings");
}
