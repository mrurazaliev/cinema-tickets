import Link from "next/link";
import { getT } from "@/shared/lib/i18n/server";
import { buttonVariants } from "@/shared/ui/button";

// dark 404 in the site's style (instead of Next's white default)
export default async function NotFound() {
  const t = await getT();
  return (
    <main className="grid min-h-[70vh] place-items-center px-4 text-center">
      <div>
        <p className="text-7xl font-extrabold text-primary">404</p>
        <p className="mt-3 text-muted-foreground">{t.notFound}</p>
        <Link href="/movies" className={buttonVariants({ className: "mt-6" })}>{t.movies}</Link>
      </div>
    </main>
  );
}
