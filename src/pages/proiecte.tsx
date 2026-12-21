import type { GetStaticProps } from "next";
import { SeoHead } from "@/components/site/SeoHead";
import { CtaBand } from "@/components/ui/CtaBand";
import { PageHeader } from "@/components/ui/PageHeader";
import { StoryCard } from "@/components/ui/StoryCard";
import { cachedMediaUrl } from "@/lib/cached-media-url";
import { CMS_MEDIA_FALLBACK } from "@/lib/cms-media";
import { projectGroup, sortProjects, type ProjectGroup } from "@/lib/projects";
import { loadProjects } from "@/lib/queries";
import { LIST_REVALIDATE } from "@/lib/revalidate";
import { SITE_NAME } from "@/lib/seo";
import type { Project } from "@/lib/types";

type Props = {
  campaigns: Project[];
  recurring: Project[];
  occasional: Project[];
  finished: Project[];
};

const PAGE_DESCRIPTION =
  "Proiectele permanente, ocazionale și finalizate ale asociației Vă Ajutăm din Dej: școala de vară, sprijin alimentar, rechizite, cadouri de Crăciun, educație digitală și sprijin pentru familii.";

export const getStaticProps: GetStaticProps<Props> = async () => {
  const projects = sortProjects(await loadProjects());
  const of = (g: ProjectGroup) => projects.filter((p) => projectGroup(p) === g);
  return {
    props: {
      campaigns: of("campaign"),
      recurring: of("recurring"),
      occasional: of("occasional"),
      finished: of("finished"),
    },
    revalidate: LIST_REVALIDATE,
  };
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

export default function ProiectePage({ campaigns, recurring, occasional, finished }: Props) {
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
            Școala de vară, sprijin alimentar, rechizite, cadouri de Crăciun și educație digitală.
            Fiecare proiect pornește de la o nevoie pe care am văzut-o în Dej.
          </p>
        }
      />
      <ProjectBlock title="Campanii în desfășurare" note="ce facem acum" list={campaigns} />
      <ProjectBlock
        title="Proiecte permanente și recurente"
        note="le ducem mai departe în fiecare an"
        list={recurring}
      />
      <ProjectBlock
        title="Proiecte ocazionale și campanii umanitare"
        note="când apare o nevoie"
        list={occasional}
      />
      <ProjectBlock title="Proiecte finalizate" note="duse la capăt" list={finished} />
      <CtaBand />
    </>
  );
}
