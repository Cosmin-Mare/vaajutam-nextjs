import type { GetStaticPaths, GetStaticProps } from "next";
import { responsiveMedia } from "@/lib/media-variants";
import Head from "next/head";
import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PhotoGallery } from "@/components/ui/PhotoGallery";
import { resolveProjectGallery } from "@/lib/cms-media";
import { splitPostContent } from "@/lib/content";
import { getProjectById, loadProjects } from "@/lib/queries";
import { LIST_REVALIDATE } from "@/lib/revalidate";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  excerptFromPlainText,
  projectCreativeWorkJsonLd,
  SITE_NAME,
} from "@/lib/seo";

type ProjectProps = {
  id: number;
  title: string;
  content: string;
  type: string;
};

const PROJECT_KIND: Record<string, string> = {
  a: "Proiect în desfășurare",
  r: "Proiect recurent",
};

type PageProps = { project: ProjectProps; photos: string[]; thumbnail: string };

export const getStaticPaths: GetStaticPaths = async () => {
  const projects = await loadProjects();
  return {
    paths: projects.map((p) => ({ params: { id: String(p.id) } })),
    fallback: "blocking",
  };
};

export const getStaticProps: GetStaticProps<PageProps> = async (ctx) => {
  const raw = ctx.params?.id;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  if (Number.isNaN(id)) return { notFound: true };
  const project = await getProjectById(id);
  if (!project) return { notFound: true };

  const { photos, thumbnail } = resolveProjectGallery(project);
  return {
    props: {
      project: {
        id: project.id,
        title: project.title,
        content: project.content,
        type: project.type,
      },
      photos,
      thumbnail,
    },
    revalidate: LIST_REVALIDATE,
  };
};

export default function ProiectPage({ project, photos, thumbnail }: PageProps) {
  const contents = splitPostContent(project.content);
  const description = excerptFromPlainText(project.content);
  const pagePath = `/proiect/${project.id}`;
  const pageUrl = absoluteUrl(pagePath);
  const thumbAbs = absoluteUrl(thumbnail);
  const crumbs = breadcrumbJsonLd([
    { name: "Acasă", path: "/" },
    { name: "Proiecte", path: "/proiecte" },
    { name: project.title, path: pagePath },
  ]);
  const workLd = projectCreativeWorkJsonLd({
    name: project.title,
    url: pageUrl,
    image: thumbAbs,
    description,
  });

  return (
    <>
      <SeoHead
        title={`${excerptFromPlainText(project.title, 60)} | ${SITE_NAME}`}
        description={description}
        path={pagePath}
        ogImagePath={thumbnail}
        ogImageAlt={project.title}
      />
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(workLd) }}
        />
      </Head>
      <article>
        <header className="article-head">
          <Link className="article-back" href="/proiecte">
            Înapoi la proiecte
          </Link>
          <p className="article-meta">{PROJECT_KIND[project.type] ?? "Proiect încheiat"}</p>
          <h1>{project.title}</h1>
        </header>
        <div className="article-cover">
          <img
            {...responsiveMedia(thumbnail, [480, 640, 960, 1280], 1280)}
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
        </div>
        <PhotoGallery photos={photos} title={project.title} />
      </article>
      <CtaBand title="Susține acest proiect" />
    </>
  );
}
