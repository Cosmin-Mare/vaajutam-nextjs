import type { GetServerSideProps } from "next";
import { getSiteUrl } from "@/lib/seo";
import { loadPosts, loadProjects } from "@/lib/queries";

function xmlEscape(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** A post's date as YYYY-MM-DD, or nothing when it is missing or unreadable. */
function isoDay(value: unknown): string | undefined {
  const d = value instanceof Date ? value : new Date(String(value ?? ""));
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

const STATIC_PATHS = [
  "/",
  "/noutati",
  "/proiecte",
  "/centrul-armonia",
  "/despre-noi",
  "/parteneri",
  "/contact",
  "/cum-pot-ajuta",
  "/230",
  "/230/confidentialitate",
  "/newsletter/confidentialitate",
  "/motive",
];

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const base = getSiteUrl();
  const [projects, posts] = await Promise.all([loadProjects(), loadPosts()]);
  const urls: { loc: string; lastmod?: string }[] = [
    ...STATIC_PATHS.map((p) => ({ loc: `${base}${p}` })),
    ...projects.map((p) => ({ loc: `${base}/proiect/${p.id}` })),
    ...posts.map((p) => ({ loc: `${base}/noutate/${p.id}`, lastmod: isoDay(p.date) })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ loc, lastmod }) => `  <url>
    <loc>${xmlEscape(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}
  </url>`
  )
  .join("\n")}
</urlset>`;
  res.setHeader("Content-Type", "text/xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate");
  res.write(body);
  res.end();
  return { props: {} };
};

export default function SitemapXml() {
  return null;
}
