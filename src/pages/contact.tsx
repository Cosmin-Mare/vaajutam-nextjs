import { ContactForm } from "@/components/contact/ContactForm";
import { SeoHead } from "@/components/site/SeoHead";
import { PageHeader } from "@/components/ui/PageHeader";
import { SITE_NAME } from "@/lib/seo";
import { CONTACT_EMAIL } from "@/lib/site-contact";

const PAGE_DESCRIPTION =
  "Ne găsești la Dej (str. Unirii) sau scrie-ne online: telefon, e-mail, Facebook. Trimite un mesaj din formular — răspundem cât de curând putem.";

export default function ContactPage() {
  return (
    <>
      <SeoHead
        title={`Contact | ${SITE_NAME}`}
        description={PAGE_DESCRIPTION}
        path="/contact"
      />
      <PageHeader
        title="Contact"
        lead={
          <p>
            Scrie-ne un mesaj, sună-ne sau caută-ne pe Facebook. Răspundem cât de repede putem.
          </p>
        }
      />
      <section className="contact-page">
        <div className="contact-layout">
          <ContactForm />

          <aside className="contact-aside" aria-labelledby="contact-direct">
            <h2 id="contact-direct" className="contact-aside-title">
              Sau direct
            </h2>
            <dl className="contact-list">
              <div>
                <dt>Telefon</dt>
                <dd>
                  <a href="tel:+40723290245">+40 723 290 245</a>
                </dd>
              </div>
              <div>
                <dt>E-mail</dt>
                <dd>
                  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </dd>
              </div>
              <div>
                <dt>Facebook</dt>
                <dd>
                  <a
                    href="https://www.facebook.com/VoluntariDejeni"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Asociația „Vă Ajutăm din Dej”
                  </a>
                </dd>
              </div>
              <div>
                <dt>Adresă</dt>
                <dd>Str. Unirii nr. 13, bl. D1, ap. 11, Dej, jud. Cluj</dd>
              </div>
            </dl>
            <div className="contact-map-wrap">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2714.203889298232!2d23.885043788884076!3d47.13427143386159!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x4749b8a34bcf8e1b%3A0x7ed9145ecd419435!2sStrada%20Unirii%2013%2C%20Dej%20405200!5e0!3m2!1sro!2sro!4v1701691135945!5m2!1sro!2sro"
                className="map"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Locația Asociației Vă Ajutăm din Dej pe hartă"
              />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
