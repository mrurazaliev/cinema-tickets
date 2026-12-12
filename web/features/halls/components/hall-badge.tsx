import { cn } from "@/shared/lib/utils";
import { SparkIcon, StarIcon, WrenchIcon } from "@/shared/ui/icons";
import type { HallStatus } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

const pill = "inline-flex w-fit items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap";

// status pill(s): "Normal" | "★ Luxury" "+ Price ×1.5" | "WIP" "WIP • Booking closed"
export function HallBadge({ status, t, full }: { status: HallStatus; t: Dict; full?: boolean }) {
  if (status === "luxury") {
    return (
      <span className="flex flex-wrap gap-1.5">
        <span className={cn(pill, "border-gold/50 bg-gold/10 text-gold")}>
          <StarIcon className="size-3" /> {t.status_luxury}
        </span>
        {full && <span className={cn(pill, "border-gold/50 bg-gold/10 text-gold")}>+ {t.priceX}</span>}
      </span>
    );
  }
  if (status === "wip") {
    return (
      <span className="flex flex-wrap gap-1.5">
        <span className={cn(pill, "text-muted-foreground")}>
          <WrenchIcon className="size-3" /> WIP
        </span>
        {full && <span className={cn(pill, "text-muted-foreground")}>WIP • {t.bookingClosed}</span>}
      </span>
    );
  }
  return (
    <span className={cn(pill, "bg-accent text-muted-foreground")}>
      <SparkIcon className="hidden size-3" /> {t.status_normal}
    </span>
  );
}
