import { createOpenAPI } from "fumadocs-openapi/server";
import type { OpenAPIV3_1 } from "openapi-types";
import intentExamples from "./intent-examples.json";

// INTENT_SCHEMA_URL previews an unreleased middleware schema; it defaults to canary.
export const intentSchemaUrl =
  process.env.INTENT_SCHEMA_URL ??
  "https://nexus-v2.canary.avail.so/middleware/openapi/json";

// Sent by Nexus's own SDK and widgets only; a direct integration leaves them out.
const INTERNAL_HEADERS = new Set([
  "x-nexus-surface",
  "x-nexus-surface-version",
]);

type IntentExample = {
  params: Record<string, string>;
  body?: unknown;
  response: unknown;
};

/**
 * Fills each operation's parameters and body with a demo request, and its
 * 200 response with a response captured from canary for that request.
 */
function applyExamples(document: OpenAPIV3_1.Document) {
  for (const [key, example] of Object.entries(
    intentExamples as Record<string, IntentExample>,
  )) {
    const [method, path] = key.split(" ");
    const operation = document.paths?.[path]?.[method as "get" | "post"];
    if (!operation) {
      throw new Error(`Intent schema has no ${key}`);
    }

    operation.parameters = operation.parameters?.filter(
      (parameter) =>
        !INTERNAL_HEADERS.has((parameter as OpenAPIV3_1.ParameterObject).name),
    );

    for (const parameter of (operation.parameters ??
      []) as OpenAPIV3_1.ParameterObject[]) {
      const value = example.params[parameter.name];
      if (value !== undefined) parameter.example = value;
    }

    const body = (operation.requestBody as OpenAPIV3_1.RequestBodyObject)
      ?.content?.["application/json"];
    if (body && example.body !== undefined) body.example = example.body;

    // Most routes publish no response schema, so the example also creates the response.
    operation.responses ??= {};
    operation.responses["200"] ??= { description: "Success" };
    const ok = operation.responses["200"] as OpenAPIV3_1.ResponseObject;
    ok.content ??= { "application/json": {} };
    ok.content["application/json"].example = example.response;
  }
}

export const intentOpenAPI = createOpenAPI({
  input: async () => {
    const response = await fetch(intentSchemaUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Cannot load canary Intent schema: ${response.status}`);
    }
    const document = await response.json();
    // The schema's relative server URL is relative to its origin, not the docs site.
    document.servers = document.servers.map((server: { url: string }) => ({
      ...server,
      url: new URL(server.url, intentSchemaUrl).href.replace(/\/$/, ""),
    }));
    applyExamples(document);
    return { intent: document };
  },
});
