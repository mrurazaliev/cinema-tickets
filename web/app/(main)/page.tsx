import { redirect } from "next/navigation";

// landing page goes here (design coming); until then / opens the showtimes
export default function LandingPage() {
  redirect("/showtimes");
}
