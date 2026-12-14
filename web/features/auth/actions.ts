"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/shared/api/server";
import { getT } from "@/shared/lib/i18n/server";
import type { User } from "@/shared/api/types";
import { REFRESH_COOKIE, tokenCookies, type TokenPair } from "@/shared/api/tokens";

type AuthResponse = TokenPair & { user: User };
export type FormState = { error: string } | null;

async function saveTokens(data: AuthResponse) {
  const jar = await cookies();
  for (const c of tokenCookies(data)) jar.set(c);
  jar.delete("token"); // the old single login cookie, before JWT
}

// the free API wakes up slowly: say so in the user's language instead of a bare "Error"
async function authError(error: unknown) {
  if (!(error instanceof ApiError) || error.status >= 500) return (await getT()).serverWaking;
  return error.message;
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  let role: User["role"] = "user";
  try {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email: formData.get("email"), password: formData.get("password") },
    });
    await saveTokens(data);
    role = data.user.role;
  } catch (error) {
    return { error: await authError(error) };
  }
  // only our own pages (a "next" like https://evil.site is ignored); logged-in users start at the showtimes
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") && next !== "/" ? next : role === "admin" ? "/admin" : "/");
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("password") !== formData.get("confirm")) {
    return { error: (await getT()).passwordsDiffer };
  }
  try {
    const data = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: { name: formData.get("name"), email: formData.get("email"), phone: formData.get("phone"), password: formData.get("password") },
    });
    await saveTokens(data);
  } catch (error) {
    return { error: await authError(error) };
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
