import { create } from "zustand";

type SeatsState = {
  sessionId: number | null;
  seats: string[];
  toggle: (sessionId: number, seat: string) => void;
  clear: () => void;
};

// Seats the user clicked on the booking page (not saved until "Book")
export const useSeats = create<SeatsState>((set) => ({
  sessionId: null,
  seats: [],
  toggle: (sessionId, seat) =>
    set((state) => {
      const seats = state.sessionId === sessionId ? state.seats : [];
      return {
        sessionId,
        seats: seats.includes(seat) ? seats.filter((s) => s !== seat) : [...seats, seat],
      };
    }),
  clear: () => set({ sessionId: null, seats: [] }),
}));
