import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "5mb" }, // poster uploads
  },
  // old addresses (bookmarks, shared links) -> the new pages; the query string is kept
  async redirects() {
    return [
      // no landing page: the movies list is the home page (/)
      { source: "/movies", destination: "/", permanent: false },
      { source: "/showtimes", destination: "/", permanent: true },
      { source: "/sessions/:id", destination: "/booking/:id", permanent: true },
      { source: "/my-tickets", destination: "/tickets", permanent: true },
    ];
  },
};

export default nextConfig;
