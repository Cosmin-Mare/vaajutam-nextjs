import type { GetStaticProps } from "next";
import Link from "next/link";
import { NewsletterSubscribeBlock } from "@/components/noutati/NewsletterSubscribeBlock";
import { SeoHead } from "@/components/site/SeoHead";
import { StoryCard } from "@/components/ui/StoryCard";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { CMS_MEDIA_FALLBACK } from "@/lib/cms-media";
import { formatRoDate } from "@/lib/format-date";
import { loadMembers, loadPosts, loadProjects } from "@/lib/queries";
import { LIST_REVALIDATE } from "@/lib/revalidate";
import { DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/seo";

type Teaser = { id: number; title: string; image: string; date?: string };
type ProjectTeaser = { id: number; name: string; blurb: string; image: string; kind: string };

type Props = {
  posts: Teaser[];
  projects: ProjectTeaser[];
  memberCount: number;
  projectCount: number;
};

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [posts, projects, members] = await Promise.all([loadPosts(), loadProjects(), loadMembers()]);
  const latest = [...posts]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      title: p.title,
      image: cachedMediaUrl(p.thumbnailUrl) || CMS_MEDIA_FALLBACK,
      date: p.date instanceof Date ? p.date.toISOString() : String(p.date),
    }));
  // Running projects first, then the ones repeated every year; finished ones stay on /proiecte.
  const current = [
    ...projects.filter((p) => p.type === "a"),
    ...projects.filter((p) => p.type === "r"),
  ]
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      ...splitProjectTitle(p.title),
      image: cachedMediaUrl(p.thumbnailUrl) || CMS_MEDIA_FALLBACK,
      kind: p.type === "a" ? "În desfășurare" : "Proiect recurent",
    }));
  return {
    props: {
      posts: latest,
      projects: current,
      memberCount: members.length,
      projectCount: projects.length,
    },
    revalidate: LIST_REVALIDATE,
  };
};

/**
 * Project titles in the CMS are a name and a sentence joined by a dash
 * ("„O Șansă la Viață” - un proiect prin care…"). The card shows them apart.
 */
function splitProjectTitle(title: string): { name: string; blurb: string } {
  const clean = title.replace(/\s+/g, " ").trim();
  const m = clean.match(/^(.{3,60}?)\s[-–—]\s(.+)$/);
  if (!m) return { name: clean, blurb: "" };
  const name = m[1].replace(/^[„“”"«]+|[„“”"»]+$/g, "").trim();
  const blurb = m[2].charAt(0).toUpperCase() + m[2].slice(1);
  return { name, blurb };
}

/** Romanian puts "de" between a number and its noun from 20 upwards ("45 de membri"). */
function withDe(n: number, noun: string) {
  const lastTwo = n % 100;
  return lastTwo === 0 || lastTwo >= 20 ? `${n} de ${noun}` : `${n} ${noun}`;
}

export default function HomePage({ posts, projects, memberCount, projectCount }: Props) {
  return (
    <>
      <SeoHead
        title={`${SITE_NAME} — asociație caritabilă în Dej, Cluj`}
        description={DEFAULT_DESCRIPTION}
        path="/"
      />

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
            <Link className="btn-va btn-va-light" href="#ce-facem">
              Vezi ce facem
            </Link>
            <Link className="btn-va btn-va-ghost-light" href="/cum-pot-ajuta">
              Cum poți ajuta
            </Link>
          </div>
        </div>
      </section>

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

      <section className="home-about">
        <div className="section-inner home-about-inner">
          <div className="home-about-photo">
            <img
              src="/images/carousel/landscape/carousel-img-1-1280.webp"
              srcSet="/images/carousel/landscape/carousel-img-1-640.webp 640w, /images/carousel/landscape/carousel-img-1-1280.webp 1280w"
              sizes="(max-width: 760px) 100vw, 560px"
              alt="Voluntarii asociației, în veste roz, la o acțiune în Dej"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="home-about-text">
            <h2 className="section-title">Cine suntem</h2>
            <p>
              În martie 2020, câțiva oameni de bine din Dej au pornit grupul de voluntari Vă Ajutăm
              din Dej. De atunci grupul a devenit asociație
              {memberCount > 0 ? <> și a ajuns la {withDe(memberCount, "membri")}</> : null}.
            </p>
            <p>
              {projectCount > 0 ? <>Până acum am pornit {withDe(projectCount, "proiecte")} </> : <>Facem proiecte </>}
              de educație, sănătate și sprijin pentru familiile din Dej și din împrejurimi, cu
              ajutorul a zeci de sponsori și parteneri locali.
            </p>
            <div className="text-links">
              <Link href="/despre-noi">Despre noi și echipa</Link>
              <Link href="/motive">5 motive să ne susții</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="home-help" aria-labelledby="home-help-title">
        <div className="section-inner">
          <h2 id="home-help-title" className="section-title">
            Cum poți ajuta
          </h2>
          <div className="help-grid">
            <Link className="help-tile help-tile--main" href="/cum-pot-ajuta#formular-230">
              <span className="help-tile-figure" aria-hidden>
                3,5%
              </span>
              <span className="help-tile-title">din impozitul tău poate ajunge la noi</span>
              <span className="help-tile-text">
                Completezi Formularul 230 online, în cam un minut. Nu plătești nimic în plus, iar noi
                ne ocupăm de depunere.
              </span>
              <span className="help-tile-link">Completează formularul</span>
            </Link>
            <Link className="help-tile" href="/cum-pot-ajuta#donez">
              <span className="help-tile-title">Donează</span>
              <span className="help-tile-text">
                Cu cardul, o dată sau recurent, ori prin transfer bancar, BT Pay, Revolut sau PayPal.
              </span>
              <span className="help-tile-link">Alege suma</span>
            </Link>
            <Link className="help-tile" href="/cum-pot-ajuta#companii">
              <span className="help-tile-title">Pentru companii</span>
              <span className="help-tile-text">
                Firma ta poate direcționa 20% din impozitul pe profit printr-un contract de
                sponsorizare.
              </span>
              <span className="help-tile-link">Vezi pașii</span>
            </Link>
            <Link className="help-tile" href="/cum-pot-ajuta#voluntar">
              <span className="help-tile-title">Fii voluntar</span>
              <span className="help-tile-text">
                Scrie-ne și te chemăm la următoarea acțiune.
              </span>
              <span className="help-tile-link">Alătură-te</span>
            </Link>
          </div>
        </div>
      </section>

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
