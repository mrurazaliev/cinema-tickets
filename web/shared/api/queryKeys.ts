export const queryKeys = {
  sessions: {
    detail: (id: number) => ["sessions", id] as const,
  },
};
