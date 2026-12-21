import type { GetStaticProps } from "next";
import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { mediaAt } from "@/lib/media-variants";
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
            mediaAt(cachedMediaUrl(member.photoUrl), 320) ||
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

/**
 * The board as a tree: the president on top, the vice-presidents under them,
 * then the secretary and the other board members. Order inside a row follows the data.
 */
function councilLevels(council: Member[]): Member[][] {
  const role = (m: Member) => m.status.trim().toLowerCase();
  const president = council.filter((m) => role(m).startsWith("președinte"));
  const vices = council.filter((m) => role(m).startsWith("vicepreședinte"));
  const rest = council.filter((m) => !president.includes(m) && !vices.includes(m));
  if (president.length === 0 && council.length > 0) {
    return [[council[0]], council.slice(1)].filter((row) => row.length > 0);
  }
  return [president, vices, rest].filter((row) => row.length > 0);
}

function CouncilTree({ council }: { council: Member[] }) {
  return (
    <div className="council-tree">
      {councilLevels(council).map((row, i) => (
        <ul
          key={row[0].id}
          className={`council-row council-row--${i === 0 ? "top" : "branch"}`}
          style={{ ["--n" as string]: row.length }}
        >
          {row.map((member) => (
            <TeamMemberTile key={member.id} member={member} />
          ))}
        </ul>
      ))}
    </div>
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
          src: "/images/carousel/landscape/carousel-img-1-1280.webp",
          srcSet:
            "/images/carousel/landscape/carousel-img-1-640.webp 640w, /images/carousel/landscape/carousel-img-1-1280.webp 1280w",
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
              <CouncilTree council={council} />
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
