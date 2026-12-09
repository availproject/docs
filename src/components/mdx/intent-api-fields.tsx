import type { RenderContext } from "fumadocs-openapi";
import type { ReactNode } from "react";
import { ChildAttributes } from "./intent-api-client";

/** The subset of a dereferenced JSON Schema the field list reads. */
export type JsonSchema = {
  type?: string | string[];
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
  enum?: unknown[];
  const?: unknown;
  default?: unknown;
  pattern?: string;
  format?: string;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  minItems?: number;
  maxItems?: number;
  minLength?: number;
  maxLength?: number;
  deprecated?: boolean;
};

const variantsOf = (schema: JsonSchema) => schema.anyOf ?? schema.oneOf;

const isObject = (schema: JsonSchema) =>
  schema.type === "object" || schema.properties !== undefined;

/** The literal values a field accepts, when it is an enum or a union of literals. */
function optionsOf(schema: JsonSchema): unknown[] {
  if (schema.enum) return schema.enum;
  if (schema.const !== undefined) return [schema.const];
  return (variantsOf(schema) ?? []).flatMap((variant) =>
    variant.const !== undefined ? [variant.const] : (variant.enum ?? []),
  );
}

// The plain types a union is made of, with each literal counted as its base type.
function baseTypes(schema: JsonSchema): string[] {
  const variants = variantsOf(schema);
  if (variants) return variants.flatMap(baseTypes);
  // Elysia accepts a body integer as a numeric string too.
  if (schema.format === "integer") return ["integer"];
  return [typeLabel({ ...schema, const: undefined, enum: undefined })];
}

function typeLabel(schema: JsonSchema): string {
  const variants = variantsOf(schema);
  if (variants) {
    if (variants.every((v) => v.const !== undefined || v.enum)) {
      return `enum<${baseTypes(variants[0])[0]}>`;
    }
    return [...new Set(baseTypes(schema))].join(" | ");
  }
  if (schema.enum || schema.const !== undefined) {
    const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
    return `enum<${type ?? typeof (schema.const ?? schema.enum?.[0])}>`;
  }
  if (schema.type === "array") return `${typeLabel(schema.items ?? {})}[]`;
  if (isObject(schema)) return "object";
  if (Array.isArray(schema.type)) return schema.type.join(" | ");
  return schema.type ?? "any";
}

function range(
  name: string,
  min?: number,
  max?: number,
  exclusiveMin?: number,
  exclusiveMax?: number,
): string | undefined {
  const low =
    exclusiveMin !== undefined
      ? `${exclusiveMin} < `
      : min !== undefined
        ? `${min} <= `
        : "";
  const high =
    exclusiveMax !== undefined
      ? ` < ${exclusiveMax}`
      : max !== undefined
        ? ` <= ${max}`
        : "";
  return low || high ? `${low}${name}${high}` : undefined;
}

const show = (value: unknown) =>
  typeof value === "string" ? value : JSON.stringify(value);

function Pill({
  children,
  className = "bg-fd-muted text-fd-muted-foreground",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`rounded-md px-1.5 py-0.5 font-mono text-xs ${className}`}>
      {children}
    </span>
  );
}

function InfoLine({ label, values }: { label: string; values: string[] }) {
  return (
    <p className="mt-3 text-sm text-fd-muted-foreground">
      {label}:{" "}
      {values.map((value, i) => (
        <span key={value}>
          {i > 0 && ", "}
          <code className="rounded bg-fd-muted px-1 py-0.5 text-xs text-fd-foreground">
            {value}
          </code>
        </span>
      ))}
    </p>
  );
}

/** The fields nested inside a field: an object's properties, or each variant of a union. */
function Children({ schema, ctx }: { schema: JsonSchema; ctx: RenderContext }) {
  const inner = schema.type === "array" ? (schema.items ?? {}) : schema;
  if (inner.properties && Object.keys(inner.properties).length > 0) {
    return (
      <ChildAttributes>
        <Fields schema={inner} ctx={ctx} />
      </ChildAttributes>
    );
  }

  const variants = (variantsOf(inner) ?? []).filter(
    (v) => v.properties && Object.keys(v.properties).length > 0,
  );
  if (variants.length === 0) return null;
  return (
    <ChildAttributes>
      {variants.map((variant, i) => {
        // Name each variant by the literal field that tells them apart, such as `kind`.
        const tag = Object.entries(variant.properties ?? {}).find(
          ([, prop]) => optionsOf(prop).length > 0,
        );
        const label = tag
          ? `${tag[0]}: ${optionsOf(tag[1]).map(show).join(" | ")}`
          : `Option ${i + 1}`;
        return (
          <div key={label} className="py-3">
            <p className="font-mono text-xs font-semibold text-fd-muted-foreground">
              {label}
            </p>
            <Fields schema={variant} ctx={ctx} />
          </div>
        );
      })}
    </ChildAttributes>
  );
}

/** One field: name, type, default and required pills, description, constraints, children. */
export function Field({
  name,
  schema,
  required,
  description = schema.description,
  ctx,
}: {
  name: string;
  schema: JsonSchema;
  required?: boolean;
  description?: string;
  ctx: RenderContext;
}) {
  const options = optionsOf(schema);
  const numeric = [schema, ...(variantsOf(schema) ?? [])].find(
    (s) => s.minimum !== undefined || s.maximum !== undefined,
  );
  const valueRange =
    numeric &&
    range(
      "x",
      numeric.minimum,
      numeric.maximum,
      numeric.exclusiveMinimum,
      numeric.exclusiveMaximum,
    );
  const itemsRange = range("items", schema.minItems, schema.maxItems);
  const lengthRange = range("length", schema.minLength, schema.maxLength);

  return (
    <div className="border-b py-5 last:border-b-0">
      <div className="not-prose flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-semibold text-fd-primary">
          {name}
        </span>
        <Pill>{typeLabel(schema)}</Pill>
        {schema.default !== undefined && (
          <Pill>
            <span className="opacity-70">default:</span>
            {show(schema.default)}
          </Pill>
        )}
        {required && (
          <Pill className="bg-red-500/10 text-red-600 dark:text-red-400">
            required
          </Pill>
        )}
        {schema.deprecated && (
          <Pill className="bg-amber-500/10 text-amber-600 dark:text-amber-400">
            deprecated
          </Pill>
        )}
      </div>
      {description && (
        <div className="prose-no-margin mt-3 text-sm">
          {ctx.renderMarkdown(description)}
        </div>
      )}
      {options.length > 0 && (
        <InfoLine label="Available options" values={options.map(show)} />
      )}
      {schema.pattern && <InfoLine label="Pattern" values={[schema.pattern]} />}
      {valueRange && <InfoLine label="Required range" values={[valueRange]} />}
      {itemsRange && (
        <InfoLine label="Required array length" values={[itemsRange]} />
      )}
      {lengthRange && (
        <InfoLine label="Required string length" values={[lengthRange]} />
      )}
      <Children schema={schema} ctx={ctx} />
    </div>
  );
}

/** Every property of an object schema, in declaration order. */
export function Fields({
  schema,
  ctx,
}: {
  schema: JsonSchema;
  ctx: RenderContext;
}) {
  const required = new Set(schema.required ?? []);
  return (
    <div>
      {Object.entries(schema.properties ?? {}).map(([name, prop]) => (
        <Field
          key={name}
          name={name}
          schema={prop}
          required={required.has(name)}
          ctx={ctx}
        />
      ))}
    </div>
  );
}
