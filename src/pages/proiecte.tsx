import type { GetStaticProps } from "next";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { StoryCard } from "@/components/ui/StoryCard";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { CMS_MEDIA_FALLBACK } from "@/lib/cms-media";
import { loadProjects } from "@/lib/queries";
import { LIST_REVALIDATE } from "@/lib/revalidate";
import { SITE_NAME } from "@/lib/seo";
import type { Project } from "@/lib/types";

type Props = { actual: Project[]; recurrent: Project[]; past: Project[] };

const PAGE_DESCRIPTION =
  "Proiecte sociale actuale, recurente și încheiate ale asociației Vă Ajutăm din Dej — educație, sănătate și sprijin în comunitate.";

function group(projects: Project[]) {
  const actual: Project[] = [];
  const recurrent: Project[] = [];
  const past: Project[] = [];
  for (const p of projects) {
    if (p.type === "a") actual.push(p);
    else if (p.type === "r") recurrent.push(p);
    else past.push(p);
  }
  return { actual, recurrent, past };
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const projects = await loadProjects();
  const { actual, recurrent, past } = group(projects);
  return { props: { actual, recurrent, past }, revalidate: LIST_REVALIDATE };
};

function ProjectBlock({
  title,
  note,
  list,
}: {
  title: string;
  note: string;
  list: Project[];
}) {
  if (list.length === 0) return null;
  return (
    <section className="listing">
      <div className="section-inner">
        <div className="listing-head">
          <h2 className="listing-title">{title}</h2>
          <p className="listing-note">{note}</p>
        </div>
        <div className="story-grid story-grid--3">
          {list.map((project) => (
            <StoryCard
              key={project.id}
              href={`/proiect/${project.id}`}
              title={project.title}
              image={cachedMediaUrl(project.thumbnailUrl) || CMS_MEDIA_FALLBACK}
              wide
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ProiectePage({ actual, recurrent, past }: Props) {
  return (
    <>
      <SeoHead
        title={`Proiecte | ${SITE_NAME}`}
        description={PAGE_DESCRIPTION}
        path="/proiecte"
      />
      <PageHeader
        title="Proiecte"
        lead={
          <p>
            Școli de vară, rechizite, cadouri de sărbători, cursuri de prim ajutor și donări de
            sânge. Fiecare proiect pornește de la o nevoie pe care am văzut-o în Dej.
          </p>
        }
      />
      <ProjectBlock title="În desfășurare" note="ce facem acum" list={actual} />
      <ProjectBlock title="Recurente" note="le repetăm în fiecare an" list={recurrent} />
      <ProjectBlock title="Încheiate" note="proiecte duse la capăt" list={past} />
      <CtaBand />
    </>
  );
}
