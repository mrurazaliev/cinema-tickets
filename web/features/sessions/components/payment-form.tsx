"use client";

import { useActionState, useState } from "react";
import { payAndBook, type PayState } from "../actions";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import type { Dict } from "@/shared/lib/i18n/dict";

const METHODS = ["card", "alif", "dc", "cash"] as const;
type Method = (typeof METHODS)[number];

const input = "h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary/60";

type Props = { sessionId: number; seats: string[]; total: number; t: Dict; bookingId?: number; contact: { name: string; phone: string }; guest?: boolean };

export function PaymentForm({ sessionId, seats, total, t, bookingId, contact, guest }: Props) {
  const [method, setMethod] = useState<Method>("card");
  const [state, action, pending] = useActionState<PayState, FormData>(payAndBook, { error: null });
  const label: Record<Method, string> = { card: t.payCard, alif: t.payAlif, dc: t.payDc, cash: t.payCash };
  // our own checks return a key (cardNumber, expiry...), API errors come as text
  const error = state.error && ((t as Record<string, string>)[`err_${state.error}`] ?? state.error);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="seats" value={seats.join(",")} />
      <input type="hidden" name="payment" value={method} />
      {bookingId && <input type="hidden" name="bookingId" value={bookingId} />}

      {/* who comes to the show: filled from the account, can be changed. A reservation already has them. */}
      {!bookingId && (
        <div>
          <p className="mb-1 font-semibold">{t.contactInfo}</p>
          {guest && (
            <p className="mb-3 text-xs text-muted-foreground">
              {t.guestNote} <a href="/login?next=/checkout" className="text-primary hover:underline">{t.signIn}</a>
            </p>
          )}
          {!guest && <div className="mb-3" />}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="text-muted-foreground">{t.fullName}</span>
              <input name="name" required minLength={2} autoComplete="name" defaultValue={contact.name} placeholder={t.enterName} className={input} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-muted-foreground">{t.phone}</span>
              <input name="contactPhone" type="tel" required autoComplete="tel" defaultValue={contact.phone} placeholder="+992 90 123 4567" className={input} />
            </label>
          </div>
        </div>
      )}

      <div>
        <p className="mb-3 font-semibold">{t.paymentMethod}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={cn("flex items-center gap-3 rounded-xl border p-4 text-left text-sm font-medium transition hover:border-foreground/30", method === m && "border-primary bg-primary/10")}
            >
              <span className={cn("grid size-4 place-items-center rounded-full border", method === m && "border-primary")}>
                {method === m && <span className="size-2 rounded-full bg-primary" />}
              </span>
              {label[m]}
            </button>
          ))}
        </div>
      </div>

      {method === "card" && (
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 space-y-1 text-sm">
            <span className="text-muted-foreground">{t.cardNumber}</span>
            <input name="cardNumber" inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" maxLength={19} className={input} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">{t.expiry}</span>
            <input name="expiry" autoComplete="cc-exp" placeholder="12/27" maxLength={5} className={input} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">{t.cvc}</span>
            <input name="cvc" inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={3} className={input} />
          </label>
        </div>
      )}

      {(method === "alif" || method === "dc") && (
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">{t.phone}</span>
          <input name="phone" inputMode="tel" placeholder="+992 90 123 4567" className={input} />
        </label>
      )}

      {method === "cash" && <p className="rounded-lg border bg-accent/40 p-3 text-sm text-muted-foreground">{t.cashNote}</p>}

      {error && <p className="rounded-md bg-primary/10 p-2 text-sm text-primary">{error}</p>}

      <Button size="lg" className="w-full" name="intent" value="pay" disabled={pending}>
        {pending ? t.booking : method === "cash" ? t.bookNow : `${t.payNow} ${total} TJS`}
      </Button>
      {!bookingId && (
        <Button size="lg" variant="outline" className="w-full" name="intent" value="reserve" formNoValidate disabled={pending}>
          {t.reserveLater}
        </Button>
      )}
      <p className="text-center text-xs text-muted-foreground">{t.demoNote}</p>
    </form>
  );
}
