/**
 * How long a page is kept before a visit rebuilds it from Firestore. Saving in
 * the admin app already rebuilds the pages it changes (`pages/api/revalidate.ts`),
 * so this is only a safety net: edits made straight in Firestore wait for it.
 *
 * Every rebuild starts the Firebase library, and the Hobby plan only includes
 * 4 CPU-hours a month for every project together.
 */
const WEEK = 60 * 60 * 24 * 7;

export const LIST_REVALIDATE = WEEK;

/** Static HTML fragments, partners page, and similar. */
export const FRAGMENT_REVALIDATE = WEEK;

/** Team / about page. */
export const MEMBERS_REVALIDATE = WEEK;

/**
 * A post or project that does not exist. Short, because the Facebook import can
 * give a new post the number of a deleted one, and it does not rebuild that page.
 */
export const MISSING_REVALIDATE = 60 * 60;
