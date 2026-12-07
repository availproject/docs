import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { KNOWN_PAGES } from "./known-pages";

const HOME_DIR = fileURLToPath(new URL("../app/(home)", import.meta.url));
const PAGE_FILE = /^page\.(tsx|ts|jsx|js|mdx)$/;

/** Route paths of every page under `(home)`, excluding the homepage itself. */
function homeRoutes(dir = HOME_DIR): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return homeRoutes(full);
    if (!PAGE_FILE.test(entry.name)) return [];

    const segments = relative(HOME_DIR, dir)
      .split(sep)
      .filter(Boolean)
      // Route groups like `(marketing)` do not appear in the URL.
      .filter((segment) => !/^\(.*\)$/.test(segment));
    return segments.length ? [`/${segments.join("/")}`] : [];
  });
}

describe("KNOWN_PAGES", () => {
  it("lists exactly the pages under src/app/(home)", () => {
    expect([...KNOWN_PAGES].sort()).toEqual(homeRoutes().sort());
  });
});
