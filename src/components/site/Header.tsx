"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/despre-noi", label: "Despre noi" },
  { href: "/proiecte", label: "Proiecte" },
  { href: "/centrul-armonia", label: "Centrul ARMONIA" },
  { href: "/noutati", label: "Noutăți" },
  { href: "/parteneri", label: "Parteneri" },
  { href: "/motive", label: "Motive să ajuți" },
  { href: "/contact", label: "Contact" },
];

function isNavLinkActive(href: string, pathname: string) {
  if (href === "/proiecte")
    return pathname === "/proiecte" || /^\/proiect\/[^/]+/.test(pathname);
  if (href === "/noutati")
    return pathname === "/noutati" || /^\/noutate\/[^/]+/.test(pathname);
  return pathname === href;
}

export function Header() {
  const router = useRouter();
  const { pathname } = router;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const close = () => setOpen(false);
    router.events.on("routeChangeStart", close);
    router.events.on("hashChangeStart", close);
    return () => {
      router.events.off("routeChangeStart", close);
      router.events.off("hashChangeStart", close);
    };
  }, [router]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header id="header" className={`x-bar site-header${open ? " is-open" : ""}`}>
      <div className="site-header-inner">
        <Link className="site-brand" href="/" aria-label="Vă Ajutăm din Dej, pagina principală">
          <Image src="/images/logo.png" alt="" width={40} height={40} priority />
          <span className="site-brand-name">
            Vă Ajutăm <span>din Dej</span>
          </span>
        </Link>

        <nav id="site-nav" className="site-nav" aria-label="Meniu principal">
          <ul>
            {NAV_LINKS.map(({ href, label }) => {
              const active = isNavLinkActive(href, pathname);
              return (
                <li key={href}>
                  <Link
                    className={`site-nav-link${active ? " active" : ""}`}
                    href={href}
                    aria-current={active ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="site-nav-actions">
            <Link className="btn-va btn-va-outline" href="/cum-pot-ajuta#donez">
              Donează
            </Link>
            <Link className="btn-va" href="/cum-pot-ajuta#formular-230">
              Formular 230
            </Link>
          </div>
        </nav>

        <Link className="btn-va btn-va-sm site-header-quick" href="/cum-pot-ajuta#formular-230">
          Formular 230
        </Link>
        <button
          className="site-menu-toggle"
          type="button"
          aria-controls="site-nav"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="site-menu-icon" aria-hidden />
          <span className="visually-hidden">{open ? "Închide meniul" : "Deschide meniul"}</span>
        </button>
      </div>
    </header>
  );
}
