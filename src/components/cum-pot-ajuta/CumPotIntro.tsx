import { PageHeader } from "@/components/ui/PageHeader";

export function CumPotIntro() {
  return (
    <PageHeader
      title="Cum poți ajuta"
      lead={
        <p>
          Cel mai simplu gest este Formularul 230: redirecționezi până la 3,5% din impozit, fără
          niciun cost în plus pentru tine. Durează cam un minut, iar noi ne ocupăm de depunere.
        </p>
      }
    >
      <nav className="help-jump" aria-label="Alege cum ajuți">
        <a className="btn-va" href="#formular-230">
          Completează formularul 230
        </a>
        <a className="btn-va btn-va-outline" href="#donez">
          Donează
        </a>
        <a className="btn-va btn-va-outline" href="#companii">
          Pentru companii
        </a>
        <a className="btn-va btn-va-outline" href="#voluntar">
          Fii voluntar
        </a>
      </nav>
    </PageHeader>
  );
}
