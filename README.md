# Asociația Vă Ajutăm din Dej

Website for Vă Ajutăm din Dej, a non-profit association in Dej, Romania. It presents the association's news, projects, partners and supporters, and lets people support it online, including a guided **Formular 230** flow that redirects part of their income tax to the association.

**Live:** [vaajutamdindej.ro](https://vaajutamdindej.ro)

## Highlights

**Formular 230, end to end**

Romanian taxpayers can redirect up to 3.5% of their income tax to an NGO by filing Form 230. The site turns that paperwork into a short online flow:

- **One guided form.** Supporters type their details, with no account and nothing to print.
- **On-screen signature** with signature_pad.
- **Validation.** CNP (personal numeric code) checksum validation, plus a warning if a form with the same CNP already exists for the current tax year.
- **PDF generation.** The completed, signed form is generated with pdf-lib, recorded in Firestore and uploaded to Google Drive for the association's volunteers.

**Content and data**

- Members, posts and projects migrated from the association's previous Azure SQL database to Firestore, with photos moved to Firebase Storage by a scripted migration (`npm run migrate:photos:firebase`, supports `--dry-run`)
- Cached media proxy, on-demand revalidation, sitemap and robots generated from content, and per-page SEO tags
- Newsletter sign-up and contact form

## Stack

Next.js 15 (Pages Router) · React 19 · TypeScript · Firebase Admin (Firestore, Storage) · Google Drive API · pdf-lib · signature_pad · Bootstrap

## Running locally

```bash
npm install
cp .env.example .env.local   # Firebase service account, storage bucket, Form 230 settings
npm run dev                  # http://localhost:3000
```

The Google Drive upload is optional and is skipped when its credentials are not set.

## Project structure

```
src/pages/          pages and API routes (form230, newsletter, media, health)
src/pages/230/      Formular 230 pages and privacy notice
src/components/     UI, including the form and signature components
src/lib/            Firestore access, CNP validation, PDF and Drive helpers
scripts/            photo migration to Firebase Storage
content/            static HTML fragments
```

---

Built pro bono by [Cosmin Mare](https://mare-cosmin.ro/en/).

## Newsletter

The form on the homepage and `/noutati` saves each address once in Firestore (`newsletter_emails`).
Every newsletter has an unsubscribe link to `/api/newsletter/unsubscribe`. Newsletters are written
and sent from the admin site, to everyone, to lists or to chosen people. It uses the same collection
and the same id and token rules (`src/lib/newsletter.ts` here, `src/lib/newsletter-people.ts` there):
change them together.

`tests/newsletter-store.test.ts` needs the Firestore emulator and is skipped without it:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npm test
```

## Publishing

The site runs on Firebase App Hosting in `europe-west4`. Pushing to GitHub does not publish it. From this folder:

```bash
firebase deploy --only apphosting:vaajutam --project vaajutamdindej-92a2d
```

It takes about five minutes. Server settings are in `apphosting.yaml`; the other values are in the Firebase console, under
App Hosting > Settings, and in Secret Manager. Finished pages are shared through a Cloud Storage bucket (`cache-handler.cjs`), and an edit in the admin clears them. Google's CDN can show the old page for up to a minute after that.
