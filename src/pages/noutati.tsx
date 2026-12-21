import type { GetStaticProps } from "next";
import { NewsletterSubscribeBlock } from "@/components/noutati/NewsletterSubscribeBlock";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { StoryCard } from "@/components/ui/StoryCard";
import { formatRoDate } from "@/lib/format-date";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { CMS_MEDIA_FALLBACK } from "@/lib/cms-media";
import { loadPosts } from "@/lib/queries";
import { LIST_REVALIDATE } from "@/lib/revalidate";
import { SITE_NAME } from "@/lib/seo";

type PostRow = {
  id: number;
  title: string;
  content: string;
  date: string;
  link: string;
  thumbnailUrl: string | null;
};

type Props = { posts: PostRow[] };

const PAGE_DESCRIPTION =
  "Noutăți și activități ale asociației Vă Ajutăm din Dej — proiecte sociale, campanii și implicare în comunitatea din Dej și județul Cluj.";

export const getStaticProps: GetStaticProps<Props> = async () => {
  const posts = await loadPosts();
  const rows: PostRow[] = posts.map((p) => ({
    id: p.id,
    title: p.title,
    content: p.content,
    link: p.link,
    thumbnailUrl: p.thumbnailUrl,
    date: p.date instanceof Date ? p.date.toISOString() : String(p.date),
  }));
  return { props: { posts: rows }, revalidate: LIST_REVALIDATE };
};

export default function NoutatiPage({ posts }: Props) {
  return (
    <>
      <SeoHead
        title={`Noutăți | ${SITE_NAME}`}
        description={PAGE_DESCRIPTION}
        path="/noutati"
      />
      <PageHeader
        title="Noutăți"
        lead={<p>Ce am făcut în ultima vreme, cu poze de la fiecare acțiune.</p>}
      >
        <div className="page-header-newsletter">
          <p>Primește noutățile pe e-mail:</p>
          <NewsletterSubscribeBlock returnTo="/noutati" />
        </div>
      </PageHeader>
      <section className="listing">
        <div className="section-inner">
          <h2 className="visually-hidden">Toate noutățile</h2>
          <div className="story-grid story-grid--3">
            {posts.map((post, index) => (
              <StoryCard
                key={post.id}
                href={`/noutate/${post.id}`}
                title={post.title}
                image={cachedMediaUrl(post.thumbnailUrl) || CMS_MEDIA_FALLBACK}
                meta={formatRoDate(post.date)}
                eager={index < 3}
              />
            ))}
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
