import type { GetStaticProps } from "next";
import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { loadMembers } from "@/lib/queries";
import { MEMBERS_REVALIDATE } from "@/lib/revalidate";
import { SITE_NAME } from "@/lib/seo";
import type { Member } from "@/lib/types";

type Props = { council: Member[]; notCouncil: Member[] };

function TeamMemberTile({ member }: { member: Member }) {
  const inner = (
    <>
      <span className="member-photo">
        <img
          src={
            cachedMediaUrl(member.photoUrl) ||
            `/images/members/${member.name.replaceAll(" ", "_")}.webp`
          }
          alt=""
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="member-name">{member.name}</span>
      <span className="member-role">{member.status}</span>
    </>
  );
  return (
    <li className="member-tile">
      {member.link ? (
        <a href={member.link} target="_blank" rel="noreferrer">
          {inner}
        </a>
      ) : (
        <div>{inner}</div>
      )}
    </li>
  );
}

const OBJECTIVES = [
  {
    title: "O comunitate solidă",
    text: "Organizăm și oferim servicii sociale, medicale, educaționale și economice pentru oamenii vulnerabili din Dej și din împrejurimi.",
  },
  {
    title: "Oportunități noi",
    text: "Sprijinim dezvoltarea socio-economică a persoanelor defavorizate, ca să aibă mai multe șanse.",
  },
  {
    title: "Implicare prin voluntariat",
    text: "Încurajăm voluntariatul prin inițiative educaționale, pentru copii, tineri și adulți.",
  },
];

const PAGE_DESCRIPTION =
  "Cine suntem: Asociația Vă Ajutăm din Dej — voluntariat, obiective sociale și echipa din Dej, județul Cluj.";

export const getStaticProps: GetStaticProps<Props> = async () => {
  const members = await loadMembers();
  const council = members.filter((m) => m.is_council);
  const notCouncil = members.filter((m) => !m.is_council);
  return { props: { council, notCouncil }, revalidate: MEMBERS_REVALIDATE };
};

export default function DespreNoiPage({ council, notCouncil }: Props) {
  return (
    <>
      <SeoHead
        title={`Despre noi | ${SITE_NAME}`}
        description={PAGE_DESCRIPTION}
        path="/despre-noi"
      />
      <PageHeader
        title="Despre noi"
        lead={
          <p>
            În martie 2020, #împreună cu câțiva oameni de bine din Dej, am pus pe picioare grupul de
            voluntari Vă Ajutăm din Dej. Astăzi suntem o asociație care face proiecte de educație,
            sănătate și sprijin pentru comunitate.
          </p>
        }
        image={{
          src: "/images/carousel/landscape/carousel-img-1.webp",
          alt: "Voluntarii asociației, în veste roz, la o acțiune în Dej",
        }}
      >
        <div className="page-header-actions">
          <Link className="btn-va" href="/proiecte">
            Proiectele noastre
          </Link>
          <Link className="btn-va btn-va-outline" href="/cum-pot-ajuta">
            Cum poți ajuta
          </Link>
        </div>
      </PageHeader>

      <section className="about-goals">
        <div className="section-inner">
          <h2 className="section-title">Ce ne propunem</h2>
          <div className="goals-grid">
            {OBJECTIVES.map((o) => (
              <div className="goal" key={o.title}>
                <h3>{o.title}</h3>
                <p>{o.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="team" aria-labelledby="echipa">
        <div className="section-inner">
          <h2 id="echipa" className="section-title">
            Echipa
          </h2>
          {council.length > 0 ? (
            <>
              <h3 className="team-subtitle">Consiliul director</h3>
              <ul className="team-grid-va team-grid-va--council">
                {council.map((member) => (
                  <TeamMemberTile key={member.id} member={member} />
                ))}
              </ul>
            </>
          ) : null}
          {notCouncil.length > 0 ? (
            <>
              <h3 className="team-subtitle">Membrii asociației</h3>
              <ul className="team-grid-va">
                {notCouncil.map((member) => (
                  <TeamMemberTile key={member.id} member={member} />
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </section>
      <CtaBand
        title="Vrei să fii unul dintre noi?"
        text="Ne bucurăm de fiecare om nou care vine la o acțiune. Scrie-ne și te anunțăm când avem nevoie de ajutor."
        primary={{ href: "/cum-pot-ajuta#voluntar", label: "Fii voluntar" }}
        secondary={{ href: "/cum-pot-ajuta#formular-230", label: "Formularul 230" }}
      />
    </>
  );
}
