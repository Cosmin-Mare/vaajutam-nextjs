import type { NextApiRequest, NextApiResponse } from "next";
import { errorLabel } from "@/lib/error-label";
import { unsubscribe } from "@/lib/newsletter";
import { CONTACT_EMAIL } from "@/lib/site-contact";

/**
 * The unsubscribe link in every newsletter. Opening it only shows a button, because mail
 * scanners open links on their own; the POST does the work. Mail apps with their own
 * "Unsubscribe" button send that POST directly (RFC 8058).
 *
 * Plain HTML rather than a site page, so the address in the link never reaches the ads tag.
 */
function page(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} | Vă Ajutăm din Dej</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fcedf4;color:#2b0a1f;font:18px/1.5 system-ui,sans-serif}
main{box-sizing:border-box;width:min(32rem,calc(100% - 2rem));margin:1rem;padding:2rem;background:#fff;border-radius:16px}
h1{margin:0 0 .5rem;font-size:1.7rem;line-height:1.2}
p{margin:0 0 1.25rem}
button{padding:.8rem 1.5rem;border:0;border-radius:999px;background:#b8235f;color:#fff;font:600 1rem system-ui,sans-serif;cursor:pointer}
a{color:#a01a50}
</style>
</head>
<body><main><h1>${title}</h1>${body}</main></body>
</html>`;
}

const HOME = `<p><a href="/">Înapoi la site</a></p>`;
const CONTACT = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Type", "text/html; charset=utf-8");

  if (req.method === "GET" || req.method === "HEAD") {
    return res.status(200).send(
      page(
        "Dezabonare de la newsletter",
        `<p>Nu îți mai trimitem noutăți pe e-mail după ce apeși butonul.</p>
<form method="post"><button type="submit">Dezabonează-mă</button></form>`,
      ),
    );
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  }

  try {
    if (await unsubscribe(req.query.id, req.query.t)) {
      return res
        .status(200)
        .send(page("Te-ai dezabonat", `<p>Nu îți mai trimitem newsletterul. Te poți abona din nou oricând, de pe site.</p>${HOME}`));
    }
    return res
      .status(400)
      .send(page("Linkul nu este valid", `<p>Deschide din nou linkul din e-mail sau scrie-ne la ${CONTACT} și te scoatem noi din listă.</p>${HOME}`));
  } catch (e) {
    console.error("newsletter unsubscribe", errorLabel(e));
    return res
      .status(500)
      .send(page("Nu a mers", `<p>Încearcă din nou în câteva minute sau scrie-ne la ${CONTACT} și te scoatem noi din listă.</p>${HOME}`));
  }
}
