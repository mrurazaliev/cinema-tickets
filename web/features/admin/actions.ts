"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/shared/api/server";
import type { Hall, Movie } from "@/shared/api/types";

const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4000";

function fail(table: string, error: unknown, extra = ""): never {
  const message = error instanceof ApiError ? error.message : "Error";
  redirect(`/admin/${table}?error=${encodeURIComponent(message)}${extra}`);
}

// Create (no id) or update (with id) one item, then go back to the list
async function save(table: string, formData: FormData, body: Record<string, unknown>) {
  const id = formData.get("id");
  let result: { moved?: number; cancelled?: number } = {};
  try {
    result = await api(id ? `/${table}/${id}` : `/${table}`, { method: id ? "PUT" : "POST", body });
  } catch (error) {
    fail(table, error, id ? `&edit=${id}` : "&modal=new");
  }
  revalidatePath("/", "layout");
  // hall made smaller: tell the admin how many bookings were moved / cancelled
  const changed = result.moved || result.cancelled ? `?moved=${result.moved ?? 0}&cancelled=${result.cancelled ?? 0}` : "";
  redirect(`/admin/${table}${changed}`);
}

async function remove(table: string, formData: FormData) {
  try {
    await api(`/${table}/${formData.get("id")}`, { method: "DELETE" });
  } catch (error) {
    fail(table, error);
  }
  revalidatePath("/", "layout");
}

// uploaded file -> URL on our API, otherwise the URL typed in the form
async function posterFrom(formData: FormData) {
  const file = formData.get("posterFile");
  if (file instanceof File && file.size > 0) {
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    const { url } = await api<{ url: string }>("/uploads", { method: "POST", body: { name: file.name, data } });
    return `${PUBLIC_API}${url}`;
  }
  return formData.get("poster") ?? "";
}

function movieBody(formData: FormData, poster: unknown) {
  const get = (k: string) => formData.get(k) ?? "";
  return {
    title: get("title"),
    titleRu: get("titleRu"),
    genreIds: formData.getAll("genreIds"),
    year: get("year"),
    duration: get("duration"),
    ageLimit: get("ageLimit"),
    rating: get("rating"),
    poster,
    description: get("description"),
    descriptionRu: get("descriptionRu"),
    director: get("director"),
    cast: get("cast"),
    trailer: get("trailer"),
  };
}

const hallFormat = (hall: Hall) => (hall.name.includes("IMAX") ? "IMAX 2D" : hall.name.includes("Dolby") ? "Dolby 2D" : "2D");

// "Add new movie & showtime": creates the movie, then its first showtime
export async function createMovieWithShowtime(formData: FormData) {
  try {
    const movie = await api<Movie>("/movies", { method: "POST", body: movieBody(formData, await posterFrom(formData)) });
    const hallId = formData.get("hallId");
    const date = formData.get("date");
    const time = formData.get("time");
    if (hallId && date && time) {
      const hall = await api<Hall>(`/halls/${hallId}`);
      await api("/sessions", {
        method: "POST",
        body: { movieId: movie.id, hallId, startsAt: `${date}T${time}:00+05:00`, price: formData.get("price") || 50, format: hallFormat(hall) },
      });
    }
  } catch (error) {
    fail("movies", error, "&modal=new");
  }
  revalidatePath("/", "layout");
  redirect("/admin/movies");
}

export async function saveMovie(formData: FormData) {
  await save("movies", formData, movieBody(formData, await posterFrom(formData)));
}

export async function saveHall(formData: FormData) {
  await save("halls", formData, {
    name: formData.get("name"),
    rows: formData.get("rows"),
    seatsPerRow: formData.get("seatsPerRow"),
    status: formData.get("status"),
    features: formData.get("features"),
  });
}

export async function saveSession(formData: FormData) {
  await save("sessions", formData, {
    movieId: formData.get("movieId"),
    hallId: formData.get("hallId"),
    startsAt: `${formData.get("startsAt")}:00+05:00`, // admin enters Dushanbe time
    price: formData.get("price"),
    format: formData.get("format"),
    subtitles: formData.get("subtitles") === "on",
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

export async function saveGenre(formData: FormData) {
  await save("genres", formData, { name: formData.get("name"), nameRu: formData.get("nameRu"), nameTj: formData.get("nameTj") });
}

export async function deleteGenre(formData: FormData) {
  await remove("genres", formData);
}

// seat control on /admin/sessions/[id]: block = book for the box office (as admin), free = take seats out of bookings
export async function blockSeats(sessionId: number, seats: string[]) {
  try {
    await api("/bookings", { method: "POST", body: { sessionId, seats, payment: "cash" } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  revalidatePath("/", "layout");
  return { error: null };
}

export async function freeSeats(sessionId: number, seats: string[]) {
  try {
    await api(`/sessions/${sessionId}/free-seats`, { method: "POST", body: { seats } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  revalidatePath("/", "layout");
  return { error: null };
}
