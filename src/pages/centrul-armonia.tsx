import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { SITE_NAME } from "@/lib/seo";

/**
 * Centrul Comunitar ARMONIA, the association's strategic project. It is still being planned,
 * so the page must not read as if the centre already runs.
 *
 * The association has yet to send the concept, the drawings of the future building, the
 * beneficiaries, the planned activities and how far the project has got. Each list below
 * shows its section only once it has content, so fill them in as the texts arrive.
 */
const CONCEPT: string[] = [];
const BENEFICIARIES: string[] = [];
const ACTIVITIES: string[] = [];
/** Drawings or renders of the future building: files under /public/images/armonia. */
const BUILDING_IMAGES: { src: string; alt: string }[] = [];
const STAGE =
  "Centrul este în dezvoltare și nu funcționează încă. Pe măsură ce proiectul avansează, scriem aici fiecare pas.";

const PAGE_DESCRIPTION =
  "Centrul Comunitar ARMONIA, proiectul strategic al asociației Vă Ajutăm din Dej. Un proiect în dezvoltare: ce vrem să construim și cum te poți implica.";

const WAYS_TO_HELP = [
  {
    title: "Donează",
    text: "Donațiile susțin activitatea asociației și proiectele ei.",
    href: "/cum-pot-ajuta#donez",
    link: "Alege cum donezi",
  },
  {
    title: "Formularul 230",
    text: "Redirecționezi până la 3,5% din impozit către asociație, fără să plătești nimic în plus.",
    href: "/cum-pot-ajuta#formular-230",
    link: "Completează formularul",
  },
  {
    title: "Pentru companii",
    text: "Firma ta poate susține asociația printr-un contract de sponsorizare.",
    href: "/cum-pot-ajuta#companii",
    link: "Vezi pașii",
  },
  {
    title: "Vorbește cu noi",
    text: "Dacă vrei să te implici altfel, cu timp, materiale sau idei, scrie-ne.",
    href: "/contact",
    link: "Contactează-ne",
  },
];

function TextSection({ id, title, paragraphs }: { id: string; title: string; paragraphs: string[] }) {
  if (paragraphs.length === 0) return null;
  return (
    <section className="armonia-section" aria-labelledby={id}>
      <div className="section-inner armonia-prose">
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </section>
  );
}

export default function CentrulArmoniaPage() {
  return (
    <>
      <SeoHead
        title={`Centrul Comunitar ARMONIA | ${SITE_NAME}`}
        description={PAGE_DESCRIPTION}
        path="/centrul-armonia"
      />
      <PageHeader
        title="Centrul Comunitar ARMONIA"
        lead={
          <p>
            Proiectul strategic al asociației. Este un proiect în dezvoltare: centrul nu
            funcționează încă.
          </p>
        }
      >
        <div className="page-header-actions">
          <Link className="btn-va" href="#implicare">
            Cum te poți implica
          </Link>
        </div>
      </PageHeader>

      <section className="armonia-section armonia-stage" aria-labelledby="stadiu">
        <div className="section-inner armonia-prose">
          <p className="armonia-badge">Proiect în dezvoltare</p>
          <h2 id="stadiu" className="section-title">
            Stadiul proiectului
          </h2>
          <p>{STAGE}</p>
        </div>
      </section>

      <TextSection id="concept" title="Conceptul" paragraphs={CONCEPT} />

      {BUILDING_IMAGES.length > 0 ? (
        <section className="armonia-section" aria-labelledby="cladirea">
          <div className="section-inner">
            <h2 id="cladirea" className="section-title">
              Viitoarea clădire
            </h2>
            <div className="story-grid story-grid--2">
              {BUILDING_IMAGES.map((img) => (
                <img key={img.src} className="armonia-image" src={img.src} alt={img.alt} loading="lazy" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <TextSection id="beneficiari" title="Pentru cine" paragraphs={BENEFICIARIES} />
      <TextSection id="activitati" title="Ce activități propunem" paragraphs={ACTIVITIES} />

      <section id="implicare" className="about-goals" aria-labelledby="implicare-title">
        <div className="section-inner">
          <h2 id="implicare-title" className="section-title">
            Cum te poți implica
          </h2>
          <div className="goals-grid">
            {WAYS_TO_HELP.map((w) => (
              <div className="goal" key={w.title}>
                <h3>{w.title}</h3>
                <p>{w.text}</p>
                <Link className="section-more" href={w.href}>
                  {w.link}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
