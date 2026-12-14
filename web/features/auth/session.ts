import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { api, ApiError } from "@/shared/api/server";
import type { User } from "@/shared/api/types";
import { ACCESS_COOKIE } from "@/shared/api/tokens";

// cache(): header and page share one /auth/me call per request.
// Only a 401 means "not logged in". When the API is asleep or slow we don't know yet:
// "down" is true then, so requireUser() shows an error instead of throwing the user out to /login.
const loadUser = cache(async (): Promise<{ user: User | null; down: boolean }> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return { user: null, down: false };
  try {
    return { user: await api<User>("/auth/me"), down: false };
  } catch (error) {
    return { user: null, down: !(error instanceof ApiError && error.status === 401) };
  }
});

export async function getUser() {
  return (await loadUser()).user;
}

export async function requireUser() {
  const { user, down } = await loadUser();
  if (down) throw new Error("Server is starting up, try again in a few seconds");
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
