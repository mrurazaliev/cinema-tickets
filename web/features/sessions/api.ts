import { useQuery } from "@tanstack/react-query";
import { clientGet } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/queryKeys";
import type { Session } from "@/shared/api/types";

async function getSession(id: number, signal: AbortSignal): Promise<Session> {
  return clientGet<Session>(`/sessions/${id}`, signal);
}

// Session with taken seats, refreshed every 5 seconds so other people's bookings show up
export function useSessionQuery(initial: Session) {
  return useQuery({
    queryKey: queryKeys.sessions.detail(initial.id),
    queryFn: ({ signal }) => getSession(initial.id, signal),
    initialData: initial,
    refetchInterval: 5000,
  });
}
