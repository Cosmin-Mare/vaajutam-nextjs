import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { CookieSettingsLink } from "@/components/site/CookieBanner";
import { NAV_LINKS } from "@/components/site/Header";
import { CONTACT_EMAIL } from "@/lib/site-contact";

export function Footer() {
  return (
    <>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <Link className="site-brand site-brand-light" href="/">
              <Image src="/images/logo.png" alt="" width={48} height={48} />
              <span className="site-brand-name">
                Vă Ajutăm <span>din Dej</span>
              </span>
            </Link>
            <p>Împreună dăruim zâmbete. Voluntari din Dej, din martie 2020.</p>
            <Link className="btn-va btn-va-light" href="/cum-pot-ajuta#formular-230">
              Completează formularul 230
            </Link>
          </div>

          <nav className="site-footer-col" aria-label="Pagini">
            <h2>Pagini</h2>
            <ul>
              {NAV_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
              <li>
                <Link href="/cum-pot-ajuta">Cum poți ajuta</Link>
              </li>
            </ul>
          </nav>

          <div className="site-footer-col">
            <h2>Contact</h2>
            <ul>
              <li>Str. Unirii nr. 13, bl. D1, ap. 11, Dej, jud. Cluj</li>
              <li>
                <a href="tel:+40723290245">+40 723 290 245</a>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/VoluntariDejeni"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Facebook
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="site-footer-base">
          <span>© 2026 Asociația Vă Ajutăm din Dej, CIF 42960042</span>
          <CookieSettingsLink />
          <span>
            Site realizat de{" "}
            <a href="https://mare-cosmin.ro" target="_blank" rel="noopener noreferrer">
              Mare Cosmin
            </a>
          </span>
        </div>
      </footer>
      <Script src="/js/main.js" strategy="afterInteractive" />
    </>
  );
}
