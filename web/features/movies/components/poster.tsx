import type { Movie } from "@/shared/api/types";

const colors = [
  "from-rose-600 to-orange-400",
  "from-sky-700 to-cyan-400",
  "from-violet-700 to-fuchsia-400",
  "from-emerald-700 to-lime-400",
  "from-amber-600 to-yellow-300",
  "from-slate-800 to-indigo-500",
];

// Shows the poster image, or a colored card with the title when there is no image
export function Poster({ movie, className = "" }: { movie: Movie; className?: string }) {
  if (movie.poster) {
    return <img src={movie.poster} alt={movie.title} className={`aspect-[2/3] w-full rounded object-cover ${className}`} />;
  }

  return (
    <div
      className={`flex aspect-[2/3] w-full flex-col justify-end rounded bg-gradient-to-br p-3 text-white ${colors[movie.id % colors.length]} ${className}`}
    >
      <span className="text-xs opacity-80">{movie.genre}</span>
      <span className="font-bold leading-tight">{movie.title}</span>
    </div>
  );
}
