import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { register, AuthForm } from "@/features/auth";

export default async function RegisterPage() {
  const t = await getT();

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold">{t.createAccount}</h1>
        <p className="text-muted-foreground">{t.createAccountSub}</p>
      </div>
      <AuthForm action={register} t={t} mode="register" />
      <p className="text-center text-sm text-muted-foreground">
        {t.haveAccount}{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">{t.signIn}</Link>
      </p>
    </div>
  );
}
