import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const nextConfigDir = path.dirname(fileURLToPath(import.meta.url));

/** Set only on Firebase App Hosting (apphosting.yaml). */
const pageCacheBucket = process.env.PAGE_CACHE_BUCKET;

/**
 * Pages everybody sees the same way. Next.js would let Google's CDN keep them for as long as `revalidate` says, a week, and
 * nothing can clear that CDN after an edit in the admin app. So it keeps them for a minute and then asks the server, which
 * has the finished page in the shared cache (cache-handler.cjs).
 */
const PUBLIC_PAGES = [
  "/",
  "/:page(noutati|proiecte|despre-noi|parteneri|centrul-armonia|contact|cum-pot-ajuta|motive|230)",
  "/noutate/:id",
  "/proiect/:id",
];

const nextConfig: NextConfig = {
  ...(pageCacheBucket
    ? { cacheHandler: path.join(nextConfigDir, "cache-handler.cjs"), cacheMaxMemorySize: 0 }
    : {}),
  async headers() {
    if (!pageCacheBucket) return [];
    return PUBLIC_PAGES.map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=60, stale-while-revalidate=300" }],
    }));
  },
  // Lock tracing to this app when a parent directory also has a lockfile.
  outputFileTracingRoot: path.join(nextConfigDir),
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    return config;
  },
  async redirects() {
    return [
      { source: "/sustinatori", destination: "/parteneri", permanent: true },
      { source: "/230/ci", destination: "/230", permanent: true },
      {
        source: "/admin/:path*",
        destination: "https://vaajutam-admin--vaajutamdindej-92a2d.europe-west4.hosted.app/:path*",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
