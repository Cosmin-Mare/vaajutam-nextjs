import type { GetStaticPaths, GetStaticProps } from "next";
import { responsiveMedia } from "@/lib/media-variants";
import Head from "next/head";
import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PhotoGallery } from "@/components/ui/PhotoGallery";
import { resolvePostGallery } from "@/lib/cms-media";
import { formatRoDate } from "@/lib/format-date";
import { plainLetters, splitPostContent } from "@/lib/content";
import { getPostById, loadPosts } from "@/lib/queries";
import { LIST_REVALIDATE, MISSING_REVALIDATE } from "@/lib/revalidate";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  excerptFromPlainText,
  newsArticleJsonLd,
  SITE_NAME,
} from "@/lib/seo";

type PostProps = {
  id: number;
  title: string;
  content: string;
  date: string;
  link: string;
};

type PageProps = { post: PostProps; photos: string[]; thumbnail: string };

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await loadPosts();
  return {
    paths: posts.map((p) => ({ params: { id: String(p.id) } })),
    fallback: "blocking",
  };
};

export const getStaticProps: GetStaticProps<PageProps> = async (ctx) => {
  const raw = ctx.params?.id;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  if (Number.isNaN(id)) return { notFound: true };
  const post = await getPostById(id);
  if (!post) return { notFound: true, revalidate: MISSING_REVALIDATE };

  const { photos, thumbnail } = resolvePostGallery(post);
  const serial: PostProps = {
    id: post.id,
    title: plainLetters(post.title),
    content: post.content,
    date: post.date instanceof Date ? post.date.toISOString() : String(post.date),
    link: post.link,
  };
  return { props: { post: serial, photos, thumbnail }, revalidate: LIST_REVALIDATE };
};

export default function NoutatePage({ post, photos, thumbnail }: PageProps) {
  const contents = splitPostContent(post.content);
  const description = excerptFromPlainText(post.content);
  const pagePath = `/noutate/${post.id}`;
  const pageUrl = absoluteUrl(pagePath);
  const thumbAbs = absoluteUrl(thumbnail);
  const crumbs = breadcrumbJsonLd([
    { name: "Acasă", path: "/" },
    { name: "Noutăți", path: "/noutati" },
    { name: post.title, path: pagePath },
  ]);
  const articleLd = newsArticleJsonLd({
    headline: post.title,
    url: pageUrl,
    imageUrls: [thumbAbs],
    datePublished: post.date,
  });

  return (
    <>
      <SeoHead
        title={`${excerptFromPlainText(post.title, 60)} | ${SITE_NAME}`}
        description={description}
        path={pagePath}
        ogImagePath={thumbnail}
        ogImageAlt={post.title}
        ogType="article"
        articlePublishedTime={post.date}
      />
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
        />
      </Head>
      <article>
        <header className="article-head">
          <Link className="article-back" href="/noutati">
            Înapoi la noutăți
          </Link>
          <p className="article-meta">
            <time dateTime={post.date}>{formatRoDate(post.date)}</time>
          </p>
          <h1>{post.title}</h1>
        </header>
        <div className="article-cover">
          <img
            {...responsiveMedia(thumbnail, 1280)}
            sizes="(max-width: 1000px) 100vw, 1000px"
            alt=""
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="article-body">
          {contents
            .filter((c) => c.trim() !== "")
            .map((c, i) => (
              <p key={i}>{c}</p>
            ))}
          {post.link ? (
            <p>
              <a href={post.link} target="_blank" rel="noreferrer">
                Vezi postarea pe Facebook
              </a>
            </p>
          ) : null}
        </div>
        <PhotoGallery photos={photos} title={post.title} />
      </article>
      <CtaBand />
    </>
  );
}
