import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib/utils";

// small pill for meta info: format, hall tier, ADMIT ONE, status
export const badgeVariants = cva("inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold", {
  variants: {
    variant: {
      default: "border-white/10 bg-white/[0.04] text-foreground/85",
      muted: "border-white/8 bg-zinc-800/60 text-muted-foreground",
      primary: "border-primary/40 bg-primary/15 text-rose-300",
      gold: "border-gold/45 bg-gold/12 text-gold",
      success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
