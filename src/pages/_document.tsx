import { Head, Html, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="ro" suppressHydrationWarning>
      <Head>
        <link rel="icon" href="/images/logo.png" />
        <link rel="apple-touch-icon" href="/images/logo.png" />
        {/* After hydration, marks each image once loaded (or failed) so CSS can stop its
            placeholder shimmer. Marking earlier would make React's hydration see a stray attribute. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){function m(e){var t=e.target;if(window.__vaHydrated&&t&&t.tagName==='IMG')t.setAttribute('data-loaded','')}document.addEventListener('load',m,true);document.addEventListener('error',m,true)})();",
          }}
        />
      </Head>
      <body suppressHydrationWarning>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
