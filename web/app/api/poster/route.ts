// Same-origin copy of a movie poster, so the 3D hall (WebGL) may draw it on its screen:
// image.tmdb.org sends no CORS header, and WebGL refuses pictures from other sites without one.
// Only posters from TMDB or from our own API are passed through.
const API = process.env.API_URL ?? "http://127.0.0.1:4000";

// relative paths ("/uploads/x.jpg") are files of our API
function resolve(src: string) {
  try {
    const url = new URL(src, API);
    return url.hostname === "image.tmdb.org" || url.origin === new URL(API).origin ? url.href : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const src = resolve(new URL(req.url).searchParams.get("src") ?? "");
  if (!src) return new Response("Not allowed", { status: 400 });
  const res = await fetch(src, { next: { revalidate: 86400 } }).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
  return new Response(res.body, { headers: { "content-type": type, "cache-control": "public, max-age=86400, immutable" } });
}
