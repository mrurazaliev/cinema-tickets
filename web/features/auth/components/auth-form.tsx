"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/features/auth/actions";
import type { Dict } from "@/shared/lib/i18n/dict";
import { Button } from "@/shared/ui/button";
import { EyeIcon, LockIcon, MailIcon, TicketIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";

const field =
  "h-11 w-full rounded-lg border bg-background/60 px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/70 focus:ring-[3px] focus:ring-primary/20";

function PasswordInput({ name, autoComplete, icon }: { name: string; autoComplete: string; icon?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      {icon && <LockIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />}
      <input name={name} type={show ? "text" : "password"} required minLength={6} autoComplete={autoComplete} placeholder="••••••••" className={cn(field, "pr-10", icon && "pl-10")} />
      <button type="button" onClick={() => setShow(!show)} aria-label="Show password" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
        <EyeIcon className="size-4" />
      </button>
    </div>
  );
}

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  t: Dict;
  mode: "login" | "register";
  next?: string;
};

export function AuthForm({ action, t, mode, next }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const login = mode === "login";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      {!login && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>{t.fullName}</span>
          <input name="name" required autoComplete="name" placeholder={t.enterName} className={field} />
        </label>
      )}
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{login ? t.emailAddress : t.email}</span>
        <div className="relative">
          {login && <MailIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />}
          <input name="email" type="email" required autoComplete="email" placeholder="name@example.com" className={cn(field, login && "pl-10")} />
        </div>
      </label>
      {!login && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>{t.phone}</span>
          <input name="phone" type="tel" required autoComplete="tel" placeholder="+992 90 123 4567" className={field} />
        </label>
      )}
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{t.password}</span>
        <PasswordInput name="password" autoComplete={login ? "current-password" : "new-password"} icon={login} />
      </label>
      {!login && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>{t.confirmPassword}</span>
          <PasswordInput name="confirm" autoComplete="new-password" />
        </label>
      )}

      {state?.error && <p className="rounded-md bg-primary/10 p-2 text-sm text-primary">{state.error}</p>}

      <Button size="lg" className="mt-2 w-full" disabled={pending}>
        {pending ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : login && <TicketIcon className="size-4" />}
        {login ? t.signIn : t.createAccount}
      </Button>
    </form>
  );
}
