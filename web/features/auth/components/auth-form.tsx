"use client";

import { useActionState } from "react";
import type { FormState } from "@/features/auth/actions";
import type { Dict } from "@/shared/lib/i18n/dict";

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  t: Dict;
  withName?: boolean;
  submit: string;
  next?: string;
};

export function AuthForm({ action, t, withName, submit, next }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="next" value={next ?? "/"} />
      {withName && <input name="name" placeholder={t.name} required className="w-full rounded border p-2" />}
      <input name="email" type="email" placeholder={t.email} required className="w-full rounded border p-2" />
      <input name="password" type="password" placeholder={t.password} required minLength={6} className="w-full rounded border p-2" />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button disabled={pending} className="w-full rounded bg-amber-400 py-2 font-semibold disabled:opacity-50">
        {submit}
      </button>
    </form>
  );
}
