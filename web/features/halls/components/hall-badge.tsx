import { Badge } from "@/shared/ui/badge";
import type { HallStatus } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

const variants = { normal: "success", wip: "danger", luxury: "warning" } as const;
const icons = { normal: "●", wip: "⚠", luxury: "★" };

export function HallBadge({ status, t }: { status: HallStatus; t: Dict }) {
  return (
    <Badge variant={variants[status]}>
      {icons[status]} {t[`status_${status}`]}
    </Badge>
  );
}
