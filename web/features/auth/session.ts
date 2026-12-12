import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { api } from "@/shared/api/server";
import type { User } from "@/shared/api/types";

export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  try {
    return await api<User>("/auth/me");
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
