"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/shared/api/server";

// Create (no id) or update (with id) one item, then go back to the list
async function save(table: string, formData: FormData, body: Record<string, unknown>) {
  const id = formData.get("id");
  try {
    await api(id ? `/${table}/${id}` : `/${table}`, { method: id ? "PUT" : "POST", body });
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Error";
    redirect(`/admin/${table}?error=${encodeURIComponent(message)}${id ? `&edit=${id}` : ""}`);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/${table}`);
}

async function remove(table: string, formData: FormData) {
  try {
    await api(`/${table}/${formData.get("id")}`, { method: "DELETE" });
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Error";
    redirect(`/admin/${table}?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/", "layout");
}

export async function saveMovie(formData: FormData) {
  await save("movies", formData, {
    title: formData.get("title"),
    genre: formData.get("genre"),
    year: formData.get("year"),
    duration: formData.get("duration"),
    ageLimit: formData.get("ageLimit"),
    rating: formData.get("rating"),
    poster: formData.get("poster"),
    description: formData.get("description"),
  });
}

export async function saveHall(formData: FormData) {
  await save("halls", formData, {
    name: formData.get("name"),
    rows: formData.get("rows"),
    seatsPerRow: formData.get("seatsPerRow"),
    status: formData.get("status"),
  });
}

export async function saveSession(formData: FormData) {
  await save("sessions", formData, {
    movieId: formData.get("movieId"),
    hallId: formData.get("hallId"),
    startsAt: `${formData.get("startsAt")}:00+05:00`, // admin enters Dushanbe time
    price: formData.get("price"),
  });
}

export async function deleteMovie(formData: FormData) {
  await remove("movies", formData);
}

export async function deleteHall(formData: FormData) {
  await remove("halls", formData);
}

export async function deleteSession(formData: FormData) {
  await remove("sessions", formData);
}

export async function deleteBooking(formData: FormData) {
  await remove("bookings", formData);
}
