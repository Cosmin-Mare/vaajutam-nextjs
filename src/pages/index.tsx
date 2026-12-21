import type { GetStaticProps } from "next";
import Link from "next/link";
import { NewsletterSubscribeBlock } from "@/components/noutati/NewsletterSubscribeBlock";
import { SponsorTile } from "@/components/parteneri/ParteneriGrids";
import { SeoHead } from "@/components/site/SeoHead";
import { StoryCard } from "@/components/ui/StoryCard";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { CMS_MEDIA_FALLBACK } from "@/lib/cms-media";
import { formatRoDate } from "@/lib/format-date";
import { IMPACT_FIGURES, IMPACT_UPDATED } from "@/lib/impact";
import { PROJECT_GROUP_LABEL, projectGroup, sortProjects, splitProjectTitle } from "@/lib/projects";
import { loadPosts, loadProjects, loadSponsorPartners } from "@/lib/queries";
import { LIST_REVALIDATE } from "@/lib/revalidate";
import { DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/seo";
import type { Project, SponsorPartner } from "@/lib/types";

type Teaser = { id: number; title: string; image: string; date?: string };
type ProjectTeaser = { id: number; name: string; blurb: string; image: string; kind: string };

type Props = {
  posts: Teaser[];
  campaigns: ProjectTeaser[];
  projects: ProjectTeaser[];
  partners: SponsorPartner[];
};

/** How many partner logos the homepage shows; the rest are on /parteneri. */
const HOME_PARTNERS = 14;

function toTeaser(p: Project): ProjectTeaser {
  return {
    id: p.id,
    ...splitProjectTitle(p.title),
    image: cachedMediaUrl(p.thumbnailUrl) || CMS_MEDIA_FALLBACK,
    kind: PROJECT_GROUP_LABEL[projectGroup(p)],
  };
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [posts, projects, partnerRows] = await Promise.all([
    loadPosts(),
    loadProjects(),
    loadSponsorPartners(),
  ]);
  const latest = [...posts]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      title: p.title,
      image: cachedMediaUrl(p.thumbnailUrl) || CMS_MEDIA_FALLBACK,
      date: p.date instanceof Date ? p.date.toISOString() : String(p.date),
    }));
  const sorted = sortProjects(projects);
  // Sponsors first, then partners, each in the order set in the admin.
  const partners = [
    ...partnerRows.filter((r) => r.role === "sponsor"),
    ...partnerRows.filter((r) => r.role !== "sponsor"),
  ]
    .filter((r) => r.logoUrl)
    .slice(0, HOME_PARTNERS);
  return {
    props: {
      posts: latest,
      campaigns: sorted.filter((p) => projectGroup(p) === "campaign").map(toTeaser),
      projects: sorted
        .filter((p) => projectGroup(p) === "recurring")
        .slice(0, 6)
        .map(toTeaser),
      partners,
    },
    revalidate: LIST_REVALIDATE,
  };
};

export default function HomePage({ posts, campaigns, projects, partners }: Props) {
  return (
    <>
      <SeoHead
        title={`${SITE_NAME} — asociație caritabilă în Dej, Cluj`}
        description={DEFAULT_DESCRIPTION}
        path="/"
      />

      {/* 1. Who we are, with the three ways to help */}
      <section className="home-hero">
        <img
          className="home-hero-photo"
          src="/images/carousel/landscape/carousel-img-9-1280.webp"
          srcSet="/images/carousel/landscape/carousel-img-9-640.webp 640w, /images/carousel/landscape/carousel-img-9-1280.webp 1280w, /images/carousel/landscape/carousel-img-9.webp 1920w"
          sizes="100vw"
          alt="Copii dansând la o activitate organizată de voluntarii Vă Ajutăm din Dej"
          fetchPriority="high"
          decoding="async"
        />
        <div className="home-hero-panel">
          <p className="home-hero-name">Asociația Vă Ajutăm din Dej</p>
          <h1>Împreună dăruim zâmbete</h1>
          <p className="home-hero-text">
            Suntem voluntari din Dej. Din 2020 ajutăm copii, familii și bătrâni din oraș și din
            împrejurimi.
          </p>
          <div className="home-hero-actions">
            <Link className="btn-va btn-va-light" href="/cum-pot-ajuta#donez">
              Donează
            </Link>
            <Link className="btn-va btn-va-ghost-light" href="/cum-pot-ajuta#voluntar">
              Implică-te
            </Link>
            <Link className="btn-va btn-va-ghost-light" href="/cum-pot-ajuta#formular-230">
              Formularul 230
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Verified impact figures */}
      <section className="home-impact" aria-labelledby="home-impact-title">
        <div className="section-inner">
          <div className="section-head">
            <h2 id="home-impact-title" className="section-title">
              Ce am reușit împreună
            </h2>
            <p className="home-impact-updated">
              Cifre din rapoartele asociației, actualizate la{" "}
              <time dateTime={IMPACT_UPDATED}>{formatRoDate(IMPACT_UPDATED)}</time>
            </p>
          </div>
          <ul className="impact-grid">
            {IMPACT_FIGURES.map((f) => (
              <li key={f.label} className="impact-item">
                <span className="impact-figure">{f.figure}</span>
                <span className="impact-label">{f.label}</span>
                <span className="impact-detail">{f.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Campaigns running now (only when the admin marks one with type "a") */}
      {campaigns.length > 0 ? (
        <section className="home-campaigns" aria-labelledby="home-campaigns-title">
          <div className="section-inner">
            <div className="section-head">
              <h2 id="home-campaigns-title" className="section-title">
                Campanii în desfășurare
              </h2>
              <Link className="section-more" href="/cum-pot-ajuta">
                Cum poți ajuta
              </Link>
            </div>
            <div className="story-grid story-grid--3">
              {campaigns.map((p) => (
                <StoryCard
                  key={p.id}
                  href={`/proiect/${p.id}`}
                  title={p.name}
                  text={p.blurb}
                  meta={p.kind}
                  image={p.image}
                  wide
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. Main projects, in the association's order */}
      {projects.length > 0 ? (
        <section id="ce-facem" className="home-projects">
          <div className="section-inner">
            <div className="section-head">
              <h2 className="section-title">Ce facem</h2>
              <Link className="section-more" href="/proiecte">
                Toate proiectele
              </Link>
            </div>
            <div className="story-grid story-grid--3">
              {projects.map((p) => (
                <StoryCard
                  key={p.id}
                  href={`/proiect/${p.id}`}
                  title={p.name}
                  text={p.blurb}
                  meta={p.kind}
                  image={p.image}
                  wide
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 5. The community centre, the association's strategic project */}
      <section className="home-armonia" aria-labelledby="home-armonia-title">
        <div className="section-inner home-armonia-inner">
          <div>
            <p className="home-armonia-kicker">Proiect în dezvoltare</p>
            <h2 id="home-armonia-title" className="section-title">
              Centrul Comunitar ARMONIA
            </h2>
            <p>
              Este proiectul strategic al asociației. Centrul este în dezvoltare și nu
              funcționează încă. Pe pagina lui găsești stadiul proiectului și cum te poți implica.
            </p>
          </div>
          <Link className="btn-va btn-va-light" href="/centrul-armonia">
            Despre Centrul ARMONIA
          </Link>
        </div>
      </section>

      {/* 6. Latest news */}
      {posts.length > 0 ? (
        <section className="home-news">
          <div className="section-inner">
            <div className="section-head">
              <h2 className="section-title">Noutăți</h2>
              <Link className="section-more" href="/noutati">
                Toate noutățile
              </Link>
            </div>
            <div className="story-grid story-grid--3">
              {posts.map((p) => (
                <StoryCard
                  key={p.id}
                  href={`/noutate/${p.id}`}
                  title={p.title}
                  image={p.image}
                  meta={p.date ? formatRoDate(p.date) : undefined}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 7. Partners and funders */}
      {partners.length > 0 ? (
        <section className="home-partners" aria-labelledby="home-partners-title">
          <div className="section-inner">
            <div className="section-head">
              <h2 id="home-partners-title" className="section-title">
                Parteneri și finanțatori
              </h2>
              <Link className="section-more" href="/parteneri">
                Toți partenerii
              </Link>
            </div>
            <ul className="partner-grid">
              {partners.map((row) => (
                <SponsorTile key={row.id} row={row} />
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section id="newsletter" className="newsletter-band">
        <div className="section-inner newsletter-inner">
          <div>
            <h2 className="section-title">Newsletter</h2>
            <p>Află primul când pornim o campanie nouă sau când avem nevoie de ajutor.</p>
          </div>
          <NewsletterSubscribeBlock returnTo="/" />
        </div>
      </section>
    </>
  );
}
