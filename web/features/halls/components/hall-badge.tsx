import type { HallStatus } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

const styles: Record<HallStatus, string> = {
  normal: "bg-green-100 text-green-800",
  wip: "bg-red-100 text-red-800",
  luxury: "bg-amber-100 text-amber-800",
};

export function HallBadge({ status, t }: { status: HallStatus; t: Dict }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${styles[status]}`}>{t[`status_${status}`]}</span>;
}
