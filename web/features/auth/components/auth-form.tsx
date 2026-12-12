"use client";

import { useActionState } from "react";
import type { FormState } from "@/features/auth/actions";
import type { Dict } from "@/shared/lib/i18n/dict";
import { Button } from "@/shared/ui/button";
import { Input, Label } from "@/shared/ui/input";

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
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      {withName && (
        <Label>
          <span>{t.name}</span>
          <Input name="name" required autoComplete="name" />
        </Label>
      )}
      <Label>
        <span>{t.email}</span>
        <Input name="email" type="email" required autoComplete="email" />
      </Label>
      <Label>
        <span>{t.password}</span>
        <Input name="password" type="password" required minLength={6} autoComplete={withName ? "new-password" : "current-password"} />
      </Label>
      {state?.error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{state.error}</p>}
      <Button size="lg" className="w-full" disabled={pending}>
        {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        {submit}
      </Button>
    </form>
  );
}
