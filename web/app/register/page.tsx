import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { register, AuthForm } from "@/features/auth";
import { AuthCard } from "@/shared/layout/auth-card";

export default async function RegisterPage() {
  const t = await getT();

  return (
    <AuthCard title={t.register}>
      <AuthForm action={register} t={t} withName submit={t.register} />
      <p className="text-center text-sm text-muted-foreground">
        {t.haveAccount}{" "}
        <Link href="/login" className="text-primary hover:underline">{t.login}</Link>
      </p>
    </AuthCard>
  );
}
