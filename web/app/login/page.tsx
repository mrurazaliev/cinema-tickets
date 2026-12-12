import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { login, AuthForm } from "@/features/auth";
import { AuthCard } from "@/shared/layout/auth-card";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const t = await getT();

  return (
    <AuthCard title={t.login}>
      <AuthForm action={login} t={t} submit={t.login} next={next} />
      <p className="text-center text-sm text-muted-foreground">
        {t.noAccount}{" "}
        <Link href="/register" className="text-primary hover:underline">{t.register}</Link>
      </p>
      <p className="text-center text-xs text-muted-foreground/60">admin@cinema.tj / admin123 · user@cinema.tj / user123</p>
    </AuthCard>
  );
}
