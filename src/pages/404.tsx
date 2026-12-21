import Link from "next/link";
import { SeoHead } from "@/components/site/SeoHead";
import { SITE_NAME } from "@/lib/seo";

export default function NotFoundPage() {
  return (
    <>
      <SeoHead
        title={`Pagină negăsită (404) | ${SITE_NAME}`}
        description="Pagina căutată nu există pe site-ul Asociației Vă Ajutăm din Dej."
        path="/"
        noindex
      />
      <section className="not-found">
        <h1>Pagina nu există</h1>
        <p>Poate a fost mutată sau adresa are o greșeală. Te ducem înapoi?</p>
        <div className="page-header-actions">
          <Link className="btn-va" href="/">
            Pagina principală
          </Link>
          <Link className="btn-va btn-va-outline" href="/noutati">
            Noutăți
          </Link>
        </div>
      </section>
    </>
  );
}
