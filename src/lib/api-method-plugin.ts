import type { Item } from "fumadocs-core/page-tree";
import type { LoaderPlugin } from "fumadocs-core/source";

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** A sidebar page that documents one API route. */
export type ApiItem = Item & { method?: ApiMethod };

/**
 * Copies the `method` frontmatter field onto sidebar items, so API route
 * pages show an HTTP method badge beside their name.
 */
export function apiMethodPlugin(): LoaderPlugin {
  return {
    name: "api-method",
    transformPageTree: {
      file(node, filePath) {
        if (!filePath) return node;

        const file = this.storage.read(filePath);
        if (file?.format !== "page") return node;

        const method = (file.data as { method?: ApiMethod }).method;
        return method ? ({ ...node, method } as ApiItem) : node;
      },
    },
  };
}
