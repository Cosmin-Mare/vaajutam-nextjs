import type { Project } from "@/lib/types";

/**
 * Project groups, by the code typed in the admin's "Tip" field:
 * a = campaign running now, r = permanent or recurring, o = occasional / humanitarian,
 * anything else = finished.
 */
export type ProjectGroup = "campaign" | "recurring" | "occasional" | "finished";

export function projectGroup(p: Pick<Project, "type">): ProjectGroup {
  const t = String(p.type ?? "").trim().toLowerCase();
  if (t === "a") return "campaign";
  if (t === "r") return "recurring";
  if (t === "o") return "occasional";
  return "finished";
}

export const PROJECT_GROUP_LABEL: Record<ProjectGroup, string> = {
  campaign: "Campanie în desfășurare",
  recurring: "Proiect permanent",
  occasional: "Proiect ocazional",
  finished: "Proiect finalizat",
};

/**
 * The order the association asked for (email of 21 December 2026), matched on the project's
 * name so it holds whatever ids the projects get in the admin. A numeric `order` field on the
 * Firestore document wins over this list.
 */
const DEFAULT_ORDER: RegExp[] = [
  // permanent and recurring
  /împreună împlinim vise/,
  /sprijin alimentar|risipei alimentare|colecta națională de alimente/,
  /înapoi la școală/,
  /de crăciun, dăruiește un zâmbet/,
  /vreau să am un viitor/,
  /alături de ei/,
  /ziua copilului|copilăria e cadoul/,
  /bucuria primăverii/,
  /șanse egale la speranță/,
  // occasional and humanitarian
  /o șansă la viață/,
  /împreună dăruim viață/,
  /spitalul nostru/,
  // finished
  /ucraina/,
  /explorăm și învățăm/,
  /locomotiv/,
];

/** Lowercase, with the cedilla forms of ș and ț that older texts use folded into the comma forms. */
function normalize(s: string) {
  return s.toLowerCase().replace(/ş/g, "ș").replace(/ţ/g, "ț").replace(/\s+/g, " ");
}

function rank(p: Project): number {
  if (typeof p.order === "number" && Number.isFinite(p.order)) return p.order;
  // The name first; the whole title when the name alone is too short ("Dejul – Împreună pentru Ucraina – …").
  const name = normalize(splitProjectTitle(p.title).name);
  let i = DEFAULT_ORDER.findIndex((re) => re.test(name));
  if (i === -1) {
    const title = normalize(p.title);
    i = DEFAULT_ORDER.findIndex((re) => re.test(title));
  }
  return i === -1 ? 1000 : i + 1;
}

export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
}

/**
 * Project titles in the CMS are a name and a sentence joined by a dash
 * ("„O Șansă la Viață” - un proiect prin care…"). Cards show them apart.
 */
export function splitProjectTitle(title: string): { name: string; blurb: string } {
  const clean = title.replace(/\s+/g, " ").trim();
  const m = clean.match(/^(.{3,60}?)\s[-–—]\s(.+)$/);
  if (!m) return { name: clean, blurb: "" };
  const name = m[1].replace(/^[„“”"«]+|[„“”"»]+$/g, "").trim();
  const blurb = m[2].charAt(0).toUpperCase() + m[2].slice(1);
  return { name, blurb };
}
