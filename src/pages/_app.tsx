import type { AppProps } from "next/app";
import { Bricolage_Grotesque, Source_Sans_3 } from "next/font/google";
import Head from "next/head";
import Script from "next/script";
import { useEffect } from "react";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PageSkeleton } from "@/components/site/PageSkeleton";
import { RouteProgress } from "@/components/site/RouteProgress";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { usePageLoading } from "@/lib/use-page-loading";
import "bootstrap/dist/css/bootstrap.min.css";
import "@/styles/globals.css";
import "@/styles/skeletons.css";
import "@/styles/site.css";
import "@/styles/theme.css";

const displayFont = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  display: "swap",
});

const bodyFont = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export default function App({ Component, pageProps }: AppProps) {
  const pageLoading = usePageLoading();

  useEffect(() => {
    // Hydration is done: images that finished before now get marked here, later ones by _document's listener.
    (window as Window & { __vaHydrated?: boolean }).__vaHydrated = true;
    document.querySelectorAll("img").forEach((img) => {
      if (img.complete) img.setAttribute("data-loaded", "");
    });
  }, []);
  const siteStructuredData = {
    "@context": "https://schema.org",
    "@graph": [organizationJsonLd(), websiteJsonLd()],
  };

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#cb0069" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteStructuredData) }}
        />
      </Head>
      <style jsx global>{`
        :root {
          --font-display: ${displayFont.style.fontFamily};
          --font-body: ${bodyFont.style.fontFamily};
        }
      `}</style>
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=AW-11476948418"
        strategy="afterInteractive"
      />
      <Script id="gtag-config" strategy="afterInteractive">
        {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'AW-11476948418');
            gtag('event', 'conversion', { send_to: 'AW-11476948418/duUdCILElIoZEMKr0eAq' });
          `}
      </Script>
      <a className="skip-link" href="#continut">
        Sari la conținut
      </a>
      <Header />
      <RouteProgress />
      <main id="continut">
        {pageLoading ? <PageSkeleton /> : <Component {...pageProps} />}
      </main>
      <Footer />
    </>
  );
}
