import type { ParameterObject, RenderContext } from "fumadocs-openapi";
import { createAPIPage, type OperationItem } from "fumadocs-openapi/ui";
import { intentOpenAPI, intentSchemaUrl } from "@/lib/intent-openapi";
import { TryIt } from "./intent-api-client";
import { Field, Fields, type JsonSchema } from "./intent-api-fields";

const methodColors: Record<string, string> = {
  get: "bg-green-500/10 text-green-600 dark:text-green-400",
  post: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
};

const parameterSections = [
  ["header", "Headers"],
  ["path", "Path Parameters"],
  ["query", "Query Parameters"],
] as const;

// The layout receives the operation but not its route, so find the route by operationId.
function pathOf(ctx: RenderContext, operationId: string | undefined): string {
  const paths = ctx.schema.dereferenced.paths ?? {};
  for (const [path, item] of Object.entries(paths)) {
    if (
      Object.values(item ?? {}).some(
        (operation) =>
          (operation as { operationId?: string })?.operationId === operationId,
      )
    ) {
      return path;
    }
  }
  return "";
}

function SectionHeading({
  ctx,
  title,
  aside,
}: {
  ctx: RenderContext;
  title: string;
  aside?: string;
}) {
  return (
    <div className="mt-10 flex items-center justify-between gap-2 border-b pb-2">
      {ctx.renderHeading(2, title, { className: "my-0!" })}
      {aside && (
        <code className="not-prose text-xs text-fd-muted-foreground">
          {aside}
        </code>
      )}
    </div>
  );
}

// Relay-style reference: the method and URL bar with "Try it", then headers, parameters, body
// and response fields on the left; the code sample and response example stay in a sticky right
// column.
const APIPage = createAPIPage(intentOpenAPI, {
  content: {
    renderOperationLayout: (slots, ctx, method) => {
      const parameters = (method.parameters ?? []) as ParameterObject[];
      const body = method.requestBody?.content?.["application/json"];
      const responses = Object.entries(method.responses ?? {});

      return (
        <div className="flex flex-col gap-x-10 gap-y-6 @4xl:flex-row @4xl:items-start">
          <div className="min-w-0 flex-1">
            <TryIt
              method={method.method}
              server={ctx.servers[0]?.url ?? ""}
              path={pathOf(ctx, method.operationId)}
              methodClassName={methodColors[method.method.toLowerCase()] ?? ""}
            >
              {slots.apiPlayground}
            </TryIt>
            {slots.description}

            {parameterSections.map(([location, title]) => {
              const group = parameters.filter((p) => p.in === location);
              if (group.length === 0) return null;
              return (
                <section key={location}>
                  <SectionHeading ctx={ctx} title={title} />
                  {group.map((parameter) => (
                    <Field
                      key={parameter.name}
                      name={parameter.name}
                      schema={(parameter.schema ?? {}) as JsonSchema}
                      required={parameter.required}
                      description={
                        parameter.description ??
                        (parameter.schema as JsonSchema | undefined)
                          ?.description
                      }
                      ctx={ctx}
                    />
                  ))}
                </section>
              );
            })}

            {body?.schema && (
              <section>
                <SectionHeading
                  ctx={ctx}
                  title="Body"
                  aside="application/json"
                />
                <Fields schema={body.schema as JsonSchema} ctx={ctx} />
              </section>
            )}

            {responses.length > 0 && (
              <section>
                <SectionHeading
                  ctx={ctx}
                  title="Response"
                  aside={responses.map(([status]) => status).join(" · ")}
                />
                {responses.map(([status, response]) => {
                  const schema = (
                    response as {
                      content?: Record<string, { schema?: JsonSchema }>;
                    }
                  ).content?.["application/json"]?.schema;
                  return (
                    <div key={status}>
                      {response.description && (
                        <div className="prose-no-margin mt-4 text-sm">
                          {ctx.renderMarkdown(response.description)}
                        </div>
                      )}
                      {schema && <Fields schema={schema} ctx={ctx} />}
                    </div>
                  );
                })}
              </section>
            )}
          </div>
          <div className="order-first flex min-w-0 flex-col gap-4 *:shrink-0 @4xl:sticky @4xl:top-[calc(var(--header-height)+1.5rem)] @4xl:order-none @4xl:max-h-[calc(100svh-var(--header-height)-3rem)] @4xl:w-[440px] @4xl:overflow-y-auto">
            {slots.apiExample}
          </div>
        </div>
      );
    },
  },
});

/** Renders one Intent API operation from the canary schema. */
export async function IntentAPI({
  method,
  path,
}: {
  method: OperationItem["method"];
  path: `/api/v1/intent/${string}`;
}) {
  const { intent: document } = await intentOpenAPI.getSchemas();
  if (!document.dereferenced.paths?.[path]?.[method]) {
    throw new Error(`Intent schema has no ${method.toUpperCase()} ${path}`);
  }
  return (
    <div className="intent-api prose max-w-none">
      <APIPage
        document={document}
        operations={[{ path, method }]}
        showTitle={false}
        showDescription
      />
      <p className="mt-10 text-sm text-fd-muted-foreground">
        Canary · Version {document.dereferenced.info.version}. Interactive
        requests use canary. <a href={intentSchemaUrl}>View OpenAPI schema</a>.
      </p>
    </div>
  );
}
