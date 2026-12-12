import { cookies } from "next/headers";
import { dict, LANGS, type Lang } from "./dict";

export async function getLang(): Promise<Lang> {
  const value = (await cookies()).get("lang")?.value as Lang;
  return LANGS.includes(value) ? value : "ru";
}

export async function getT() {
  return dict[await getLang()];
}
