import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { login, AuthForm } from "@/features/auth";
import { TicketMark } from "@/shared/ui/logo";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const t = await getT();

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <TicketMark className="mx-auto size-8" />
        <h1 className="text-2xl font-bold">{t.welcomeBack}</h1>
        <p className="text-sm text-muted-foreground">{t.signInSub}</p>
      </div>
      <AuthForm action={login} t={t} mode="login" next={next} />
      <p className="text-center text-sm text-muted-foreground">
        {t.noAccount}{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">{t.register}</Link>
      </p>
      <p className="text-center text-[11px] text-muted-foreground/50">admin@cinema.tj / admin123 · user@cinema.tj / user123</p>
    </div>
  );
}
