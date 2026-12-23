import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { FORM230_ORG } from "@/lib/form230-config";
import { SITE_NAME } from "@/lib/seo";

export default function NewsletterPrivacyPage() {
  const email = <a href={`mailto:${FORM230_ORG.email}`}>{FORM230_ORG.email}</a>;
  return (
    <>
      <SeoHead
        title={`Confidențialitate newsletter | ${SITE_NAME}`}
        description="Ce facem cu adresa de e-mail lăsată pentru newsletter și cum te dezabonezi."
        path="/newsletter/confidentialitate"
      />
      <article className="page-230-privacy">
        <h1 className="projects-title">Informare privind datele personale — newsletter</h1>
        <p className="lead">
          Ce facem cu adresa de e-mail pe care o lași ca să primești noutăți de la asociație.
        </p>

        <h2>Cine prelucrează datele</h2>
        <p>
          Operator: <strong>{FORM230_ORG.nameDisplay}</strong>, CIF {FORM230_ORG.cui},{" "}
          {FORM230_ORG.address}. Email: {email}.
        </p>

        <h2>Ce păstrăm</h2>
        <ul>
          <li>adresa de e-mail;</li>
          <li>data abonării și, dacă e cazul, a dezabonării;</li>
          <li>numele tău, dacă ni l-ai spus;</li>
          <li>cum ai fost de acord, dacă ne-ai spus direct și nu te-ai abonat pe site;</li>
          <li>grupul în care te-am pus, de exemplu voluntari, ca să îți trimitem ce te privește;</li>
          <li>ce numere ale newsletterului ți-am trimis, ca să nu primești același e-mail de două ori.</li>
        </ul>

        <h2>De ce și în ce temei</h2>
        <p>
          Folosim adresa doar ca să îți trimitem noutăți despre campaniile și proiectele asociației.
          Temeiul este acordul tău, dat când te abonezi pe site sau când ne spui direct că vrei să le
          primești.
        </p>

        <h2>Cine mai are acces</h2>
        <p>
          Persoanele autorizate din asociație. Lista este păstrată în Google Firebase, iar
          e-mailurile pleacă prin Google Workspace. Nu vindem adresa și nu o dăm altora pentru
          publicitate.
        </p>

        <h2>Cât timp</h2>
        <p>
          Până te dezabonezi. După aceea nu îți mai trimitem nimic, dar păstrăm adresa marcată ca
          dezabonată, ca să nu fie adăugată din nou din greșeală. O ștergem de tot dacă ne ceri.
        </p>

        <h2>Drepturile tale</h2>
        <p>
          Te poți dezabona oricând din linkul aflat la finalul fiecărui e-mail. Poți cere și acces,
          rectificare sau ștergere, la {email}. Ai și dreptul de a te adresa Autorității Naționale
          de Supraveghere a Prelucrării Datelor cu Caracter Personal (ANSPDCP).
        </p>

        <p>
          <Link href="/noutati">Înapoi la noutăți</Link>
        </p>
      </article>
    </>
  );
}
