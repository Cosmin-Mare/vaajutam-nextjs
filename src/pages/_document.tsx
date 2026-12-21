import { Head, Html, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="ro" suppressHydrationWarning>
      <Head>
        <link rel="icon" href="/images/logo.png" />
        <link rel="apple-touch-icon" href="/images/logo.png" />
      </Head>
      <body suppressHydrationWarning>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
