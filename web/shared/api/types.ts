export type HallStatus = "normal" | "wip" | "luxury";

export type Movie = {
  id: number;
  title: string;
  genre: string;
  year: number;
  duration: number;
  ageLimit: string;
  rating: number;
  poster: string;
  description: string;
  titleRu: string;
  descriptionRu: string;
  director: string;
  cast: string;
  trailer?: string;
  genreIds?: number[];
};

export type Hall = {
  id: number;
  name: string;
  rows: number;
  seatsPerRow: number;
  status: HallStatus;
  features: string;
};

export type Session = {
  id: number;
  movieId: number;
  hallId: number;
  startsAt: string;
  price: number;
  format: string;
  subtitles: boolean;
  movie: Movie | null;
  hall: Hall | null;
  finalPrice: number;
  vipPrice: number;
  bookable: boolean;
  takenSeats: string[];
};

export type User = {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: "user" | "admin";
};

// set when the admin made the hall smaller: seats moved, or booking cancelled (no room)
export type BookingNotice = { type: "hall-moved" | "hall-cancelled"; from: string[]; to?: string[]; at: string };

export type Booking = {
  id: number;
  sessionId: number;
  userId: number | null; // null = guest booking (no account)
  guestToken?: string; // guest bookings only, from this browser's cookie
  seats: string[];
  total: number;
  status?: "active" | "cancelled" | "expired"; // expired = reserved, not paid within 1 day
  payment?: "card" | "alif" | "dc" | "cash" | ""; // "" = reserved, not paid; "cash" = pays at the box office
  notice?: BookingNotice | null;
  expiresAt?: string | null; // reservations only: unpaid after this time -> expired
  name?: string; // who comes to the show
  phone?: string;
  createdAt: string;
  session: Session;
  user?: User;
};

export type Genre = {
  id: number;
  name: string;
  nameRu: string;
  nameTj: string;
};
