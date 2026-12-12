import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { login } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const t = await getT();

  return (
    <main className="mx-auto mt-12 max-w-sm rounded-lg bg-white p-6 shadow-sm">
      <h1 className="mb-4 text-2xl font-bold">{t.login}</h1>
      <AuthForm action={login} t={t} submit={t.login} next={next} />
      <p className="mt-4 text-sm">
        {t.noAccount}{" "}
        <Link href="/register" className="underline">{t.register}</Link>
      </p>
      <p className="mt-2 text-xs text-gray-400">admin@cinema.tj / admin123 · user@cinema.tj / user123</p>
    </main>
  );
}
