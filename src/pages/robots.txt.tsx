import type { GetServerSideProps } from "next";
import { getSiteUrl, isIndexableDeployment } from "@/lib/seo";

/** Crawlers that take a lot and bring no visitors. Google and Bing are not on the list. */
const JUNK_BOTS = ["Bytespider", "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "BLEXBot", "PetalBot", "DataForSeoBot"];

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const base = getSiteUrl();
  const body = isIndexableDeployment()
    ? `User-agent: *
Allow: /

${JUNK_BOTS.map((bot) => `User-agent: ${bot}`).join("\n")}
Disallow: /

Sitemap: ${base}/sitemap.xml
`
    : `User-agent: *
Disallow: /
`;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate");
  res.write(body);
  res.end();
  return { props: {} };
};

export default function RobotsTxt() {
  return null;
}
