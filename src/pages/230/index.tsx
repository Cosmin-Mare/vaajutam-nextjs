import Link from "next/link";
import { CumPotAjutaForm } from "@/components/cum-pot-ajuta/CumPotAjutaForm";
import { SeoHead } from "@/components/site/SeoHead";
import { PageHeader } from "@/components/ui/PageHeader";
import { FORM230_CAMPAIGN, FORM230_ORG } from "@/lib/form230-config";
import { SITE_NAME } from "@/lib/seo";

export default function Formular230Page() {
  const taxYear = FORM230_CAMPAIGN.incomeYear;
  return (
    <>
      <SeoHead
        title={`Formular 230 | ${SITE_NAME}`}
        description={`Redirecționează până la 3,5% din impozitul pe venit din ${taxYear} către ${FORM230_ORG.nameDisplay}. Completează Formularul 230 de pe telefon.`}
        path="/230"
      />
      <PageHeader
        title="Formularul 230"
        lead={
          <>
            <p>
              Redirecționezi până la 3,5% din impozitul pe venitul din <strong>{taxYear}</strong>{" "}
              către {FORM230_ORG.nameDisplay}. Nu te costă nimic în plus și durează cam un minut.
            </p>
            <p>
              Suntem voluntari din Dej, județul Cluj, și ajutăm din 2020. Vezi{" "}
              <Link href="/proiecte">proiectele</Link> și <Link href="/despre-noi">echipa</Link>.
            </p>
            <p className="page-230-cif">
              Beneficiar: {FORM230_ORG.nameDisplay}, CIF {FORM230_ORG.cui}
            </p>
          </>
        }
      />
      <CumPotAjutaForm variant="standalone" />
    </>
  );
}
