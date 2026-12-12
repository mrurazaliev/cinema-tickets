import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { register } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth";

export default async function RegisterPage() {
  const t = await getT();

  return (
    <main className="mx-auto mt-12 max-w-sm rounded-lg bg-white p-6 shadow-sm">
      <h1 className="mb-4 text-2xl font-bold">{t.register}</h1>
      <AuthForm action={register} t={t} withName submit={t.register} />
      <p className="mt-4 text-sm">
        {t.haveAccount}{" "}
        <Link href="/login" className="underline">{t.login}</Link>
      </p>
    </main>
  );
}
