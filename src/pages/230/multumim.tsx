import Link from "next/link";
import { useEffect, useState } from "react";
import { SeoHead } from "@/components/site/SeoHead";
import { PageHeader } from "@/components/ui/PageHeader";
import { sendPendingConversion } from "@/lib/ads";
import { takeForm230Pdf } from "@/lib/form230-pdf-handoff";
import { SITE_NAME } from "@/lib/seo";
import { CONTACT_EMAIL } from "@/lib/site-contact";

export default function Form230ThanksPage() {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => sendPendingConversion("form230_submit"), []);

  useEffect(() => {
    const pdf = takeForm230Pdf();
    if (!pdf) return;
    const url = URL.createObjectURL(pdf);
    setPdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  return (
    <>
      <SeoHead
        title={`Mulțumim | ${SITE_NAME}`}
        description="Am primit Formularul 230."
        path="/230/multumim"
        noindex
      />
      <PageHeader
        title="Mulțumim! Am primit Formularul 230."
        lead={
          <>
            <p>
              Ne ocupăm noi de depunerea la ANAF. Dacă ai greșit ceva, scrie-ne la{" "}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
            <p>
              După depunere, ANAF îți va trimite o scrisoare de confirmare. Dacă datele sunt
              corecte, nu trebuie să răspunzi.
            </p>
          </>
        }
      >
        <div className="page-header-actions">
          <Link className="btn-va" href="/proiecte">
            Vezi proiectele
          </Link>
          <Link className="btn-va btn-va-outline" href="/">
            Pagina principală
          </Link>
        </div>
      </PageHeader>
      {pdfUrl ? (
        <section className="form230-pdf" aria-label="Formularul tău">
          <a className="btn-va btn-va-outline btn-va-sm" href={pdfUrl} download="Formular-230.pdf">
            Descarcă formularul (PDF)
          </a>
          <iframe title="Formular 230" src={pdfUrl} />
        </section>
      ) : null}
    </>
  );
}
