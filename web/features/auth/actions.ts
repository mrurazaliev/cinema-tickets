"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/shared/api/server";
import type { User } from "@/shared/api/types";

type AuthResponse = { token: string; user: User };
export type FormState = { error: string } | null;

async function saveToken(token: string) {
  (await cookies()).set("token", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  try {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email: formData.get("email"), password: formData.get("password") },
    });
    await saveToken(data.token);
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  redirect(String(formData.get("next") || "/"));
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("password") !== formData.get("confirm")) {
    const { getT } = await import("@/shared/lib/i18n/server");
    return { error: (await getT()).passwordsDiffer };
  }
  try {
    const data = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: { name: formData.get("name"), email: formData.get("email"), password: formData.get("password") },
    });
    await saveToken(data.token);
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  redirect("/");
}

export async function logout() {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch {}
  (await cookies()).delete("token");
  redirect("/");
}

export async function setLang(formData: FormData) {
  (await cookies()).set("lang", String(formData.get("lang")), { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}
