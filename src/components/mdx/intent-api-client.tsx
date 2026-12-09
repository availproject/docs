"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "fumadocs-ui/components/ui/collapsible";
import { ChevronRight, Play, X } from "lucide-react";
import { type ReactNode, useState } from "react";

/** The method and URL bar; "Try it" opens the playground beneath it. */
export function TryIt({
  method,
  server,
  path,
  methodClassName,
  children,
}: {
  method: string;
  server: string;
  path: string;
  methodClassName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="not-prose">
      <div className="flex items-center gap-2 rounded-xl border bg-fd-card p-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-fd-background px-2 py-1.5">
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold ${methodClassName}`}
          >
            {method.toUpperCase()}
          </span>
          {/* The server URL gives way before the path does. */}
          <code className="flex min-w-0 text-[0.8125rem]">
            <span className="truncate text-fd-muted-foreground">{server}</span>
            <span className="shrink-0">{path}</span>
          </code>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-fd-primary px-3 py-2 text-sm font-medium text-fd-primary-foreground hover:opacity-90"
        >
          {open ? "Close" : "Try it"}
          {open ? (
            <X className="size-3.5" />
          ) : (
            <Play className="size-3.5 fill-current" />
          )}
        </button>
      </div>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

/** Nested fields, collapsed behind "Show child attributes". */
export function ChildAttributes({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="not-prose mt-3 rounded-xl border"
    >
      <CollapsibleTrigger className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-fd-muted-foreground hover:text-fd-foreground">
        <ChevronRight
          className={`size-4 transition-transform ${open ? "rotate-90" : ""}`}
        />
        {open ? "Hide child attributes" : "Show child attributes"}
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-4">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
