import { Badge } from "@/shared/ui/badge";
import { StarIcon, WrenchIcon } from "@/shared/ui/icons";
import type { HallStatus } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

// hall tier: "Normal" (zinc) | "★ Luxury • Price ×1.5" (gold) | "WIP • Booking closed" (grey).
// short: just the tier word (small cards)
export function HallBadge({ status, t, short, prefix }: { status: HallStatus; t: Dict; short?: boolean; full?: boolean; prefix?: string }) {
  const lead = prefix ? `${prefix} • ` : "";
  if (status === "luxury") {
    return (
      <Badge variant="gold">
        <StarIcon className="size-3" /> {lead}{t.status_luxury}{!short && ` • ${t.priceX}`}
      </Badge>
    );
  }
  if (status === "wip") {
    return (
      <Badge variant="muted" className="text-zinc-500">
        <WrenchIcon className="size-3" /> {lead}WIP{!short && ` • ${t.bookingClosed}`}
      </Badge>
    );
  }
  return <Badge variant="muted" className="text-zinc-300">{lead}{t.status_normal}</Badge>;
}
