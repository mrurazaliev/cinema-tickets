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
  role: "user" | "admin";
};

export type Booking = {
  id: number;
  sessionId: number;
  userId: number;
  seats: string[];
  total: number;
  status?: "active" | "cancelled";
  payment?: "card" | "alif" | "dc" | "cash" | ""; // "" = reserved, not paid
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
