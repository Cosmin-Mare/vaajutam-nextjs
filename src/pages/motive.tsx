import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { SITE_NAME } from "@/lib/seo";

const items = [
  {
    title: "Impact durabil",
    text: "Contribuția ta are un impact durabil, susținând proiecte și inițiative care aduc schimbări reale.",
    img: "/images/motive/impact-donare-sange.webp",
    alt: "Voluntari la o zi de donare de sânge din proiectul „Împreună dăruim viață”",
  },
  {
    title: "Transparență și responsabilitate",
    text: "Ne angajăm să fim transparenți în utilizarea resurselor primite.",
    img: "/images/motive/transparenta-rechizite.webp",
    alt: "Voluntare cumpărând rechizite pentru campania Înapoi la școală",
  },
  {
    title: "Solidaritate în comunitate",
    text: "Prin sprijinirea asociației noastre, te alături unei comunități de oameni care împărtășesc aceleași valori.",
    img: "/images/motive/solidaritate-ucraina.webp",
    alt: "Voluntari descărcând ajutoare pentru refugiații din Ucraina",
  },
  {
    title: "Proiecte inovatoare",
    text: "Susținem proiecte inovatoare și soluții creative pentru comunitatea noastră.",
    img: "/images/motive/proiecte-laptopuri.webp",
    alt: "Laptopuri pentru copii, din proiectul „Vreau să am un viitor”",
  },
  {
    title: "Recunoștință și recompense",
    text: "În semn de recunoștință pentru sprijinul tău, ne străduim să oferim beneficii pentru susținători.",
    img: "/images/motive/recunostinta-gala.webp",
    alt: "Invitați la Gala Asociației Vă Ajutăm din Dej, decembrie 2023",
  },
];

const PAGE_DESCRIPTION =
  "Cinci motive să sprijini asociația Vă Ajutăm din Dej: impact, transparență, comunitate, proiecte inovatoare și recunoștință.";

export default function MotivePage() {
  return (
    <>
      <SeoHead
        title={`Motive să ajuți | ${SITE_NAME}`}
        description={PAGE_DESCRIPTION}
        path="/motive"
      />
      <PageHeader
        title="5 motive să ajuți"
        lead={
          <p>
            De ce merită să susții Vă Ajutăm din Dej, fie prin Formularul 230, o donație sau
            câteva ore de voluntariat.
          </p>
        }
      />
      <section className="reasons">
        <ol className="reasons-list">
          {items.map((m) => (
            <li className="reason" key={m.title}>
              <div className="reason-photo">
                <img
                  src={m.img}
                  srcSet={`${m.img.replace(".webp", "-640.webp")} 640w, ${m.img} 1200w`}
                  sizes="(max-width: 760px) 100vw, 560px"
                  alt={m.alt}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="reason-text">
                <h2>{m.title}</h2>
                <p>{m.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <CtaBand title="Ești gata să faci un bine?" />
    </>
  );
}
