/**
 * Pages that exist outside the docs content source (`src/app/(home)/`).
 *
 * Middleware answers an agent's markdown request for any other non-docs path
 * with a 404, so every page added under `(home)` must be listed here.
 * `known-pages.test.ts` fails if this set drifts from the app directory.
 */
export const KNOWN_PAGES: ReadonlySet<string> = new Set([
  "/about",
  "/contact",
  "/privacy",
]);
