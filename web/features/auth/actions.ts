"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/shared/api/server";
import type { User } from "@/shared/api/types";
import { REFRESH_COOKIE, tokenCookies, type TokenPair } from "@/shared/api/tokens";

type AuthResponse = TokenPair & { user: User };
export type FormState = { error: string } | null;

async function saveTokens(data: AuthResponse) {
  const jar = await cookies();
  for (const c of tokenCookies(data)) jar.set(c);
  jar.delete("token"); // the old single login cookie, before JWT
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  try {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email: formData.get("email"), password: formData.get("password") },
    });
    await saveTokens(data);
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
    await saveTokens(data);
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Error" };
  }
  redirect("/");
}

export async function logout() {
  const jar = await cookies();
  try {
    // revoke the refresh token on the API; the access token runs out by itself
    await api("/auth/logout", { method: "POST", body: { refresh_token: jar.get(REFRESH_COOKIE)?.value } });
  } catch {}
  for (const name of ["access_token", "refresh_token", "token"]) jar.delete(name);
  redirect("/");
}

export async function setLang(formData: FormData) {
  (await cookies()).set("lang", String(formData.get("lang")), { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}
