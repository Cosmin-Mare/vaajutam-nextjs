/**
 * Impact figures for the homepage. Only numbers the association confirmed from its
 * activity reports go here (email of 21 December 2026). Update `IMPACT_UPDATED` with them.
 */
export const IMPACT_UPDATED = "2026-12-21";

export type ImpactFigure = { figure: string; label: string; detail: string };

export const IMPACT_FIGURES: ImpactFigure[] = [
  {
    figure: "40",
    label: "de copii la școala de vară",
    detail: "„Împreună Împlinim Vise”, ediția a IV-a, 2026",
  },
  {
    figure: "84",
    label: "de copii cu rechizite",
    detail: "„Înapoi la școală”, 2026",
  },
  {
    figure: "2,5 t",
    label: "de alimente strânse (aprox.)",
    detail: "Colecta Națională de Alimente, decembrie 2026",
  },
  {
    figure: "a VII-a",
    label: "ediție de cadouri de Crăciun",
    detail: "„De Crăciun, dăruiește un zâmbet”, 2026",
  },
  {
    figure: "550+",
    label: "participări la cursuri de prim ajutor",
    detail: "în 9 grădinițe și școli, 2023–2024",
  },
  {
    figure: "400+",
    label: "participări la donări de sânge",
    detail: "6 sesiuni, 2023–2024",
  },
];
