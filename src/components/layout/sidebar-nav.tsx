"use client";
import { CaretDown, CaretUp, Envelope, Sparkle } from "@phosphor-icons/react";
import type { Node, Root } from "fumadocs-core/page-tree";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAnalytics } from "@/hooks/use-analytics";
import type { ApiItem, ApiMethod } from "@/lib/api-method-plugin";
import { getProductTree } from "@/lib/page-tree-utils";
import { getActiveProduct } from "@/lib/products";
import { cn } from "@/lib/utils";

interface SidebarNavProps extends React.ComponentProps<typeof Sidebar> {
  tree: Root;
}

const methodColors: Record<ApiMethod, string> = {
  GET: "text-green-600 dark:text-green-400",
  POST: "text-blue-600 dark:text-blue-400",
  PUT: "text-amber-600 dark:text-amber-400",
  PATCH: "text-amber-600 dark:text-amber-400",
  DELETE: "text-red-600 dark:text-red-400",
};

// Sidebar item component for pages/files
function SidebarItem({
  item,
  isActive,
  depth: _depth = 0,
  onNavigate,
}: {
  item: ApiItem;
  isActive: boolean;
  depth?: number;
  onNavigate?: (title: string, path: string) => void;
}) {
  const handleClick = () => {
    if (onNavigate) {
      onNavigate(
        typeof item.name === "string" ? item.name : String(item.name),
        item.url,
      );
    }
  };

  return (
    <Link
      href={item.url}
      onClick={handleClick}
      className={cn(
        "flex h-10 w-full min-w-0 items-center gap-2 px-4 py-2.5 text-base transition-colors",
        isActive
          ? "bg-sidebar-item-background-active text-sidebar-item-foreground-active"
          : "bg-transparent text-sidebar-item-foreground hover:bg-sidebar-item-background-hover",
      )}
    >
      {item.method && (
        <span
          className={cn(
            "w-10 shrink-0 font-mono text-xs font-semibold",
            methodColors[item.method],
          )}
        >
          {item.method}
        </span>
      )}
      <span className="flex-1 min-w-0 truncate leading-5">{item.name}</span>
    </Link>
  );
}

// Sidebar folder component with expandable children
function SidebarFolder({
  name,
  children,
  defaultExpanded = false,
  isActive = false,
  href,
  onToggle,
  onNavigate,
}: {
  name: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  isActive?: boolean;
  href?: string;
  onToggle?: (folderName: string) => void;
  onNavigate?: (title: string, path: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const chevronRef = useRef<HTMLSpanElement>(null);

  // Sync expanded state when the active route changes into this folder
  useEffect(() => {
    if (defaultExpanded) {
      setIsExpanded(true);
    }
  }, [defaultExpanded]);

  const handleClick = (e: React.MouseEvent) => {
    // Chevron click — toggle only, no navigation
    if (chevronRef.current?.contains(e.target as globalThis.Node)) {
      e.preventDefault();
      setIsExpanded((prev) => !prev);
      if (onToggle) onToggle(name);
      return;
    }

    if (href) {
      if (isActive && isExpanded) {
        // Already on this page and expanded — collapse and don't navigate
        e.preventDefault();
        setIsExpanded(false);
      } else {
        // Expand (if collapsed) and navigate
        if (!isExpanded) {
          setIsExpanded(true);
        }
        if (onNavigate) {
          onNavigate(name, href);
        }
      }
    } else {
      setIsExpanded(!isExpanded);
    }
    if (onToggle) {
      onToggle(name);
    }
  };

  const chevron = isExpanded ? (
    <CaretUp size={20} className="shrink-0 text-sidebar-item-foreground" />
  ) : (
    <CaretDown size={20} className="shrink-0 text-sidebar-item-foreground" />
  );

  const rowClassName = cn(
    "flex h-10 w-full min-w-0 items-center gap-2 px-4 py-2.5 text-base transition-colors",
    isActive
      ? "bg-sidebar-item-background-active text-sidebar-item-foreground-active"
      : "bg-transparent text-sidebar-item-foreground hover:bg-sidebar-item-background-hover",
  );

  return (
    <div className="flex flex-col w-full min-w-0">
      {href ? (
        <Link
          href={href}
          onClick={handleClick}
          className={rowClassName}
          aria-expanded={isExpanded}
        >
          <span className="flex-1 min-w-0 truncate text-left leading-5">
            {name}
          </span>
          <span
            ref={chevronRef}
            className="shrink-0 rounded-sm p-0.5 hover:bg-sidebar-item-background-hover"
          >
            {chevron}
          </span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={rowClassName}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? "Collapse section" : "Expand section"}
        >
          <span className="flex-1 min-w-0 truncate text-left leading-5">
            {name}
          </span>
          <span
            ref={chevronRef}
            className="shrink-0 rounded-sm p-0.5 hover:bg-sidebar-item-background-hover"
          >
            {chevron}
          </span>
        </button>
      )}
      {isExpanded && (
        <div className="flex gap-1 pl-4 min-w-0">
          {/* Vertical line */}
          <div className="w-px shrink-0 bg-border" />
          {/* Children wrapper */}
          <div className="flex flex-col flex-1 min-w-0">{children}</div>
        </div>
      )}
    </div>
  );
}

export default function SidebarNav({ tree, ...props }: SidebarNavProps) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const { trackEvent, trackNavigation } = useAnalytics();
  const activeProduct = getActiveProduct(pathname);

  // Persist last active product so cross-cutting pages (e.g. /docs/ai-features)
  // keep the sidebar in context instead of falling back to the root tree.
  useEffect(() => {
    if (activeProduct) {
      try {
        sessionStorage.setItem("lastActiveProduct", activeProduct.slug);
      } catch {}
    }
  }, [activeProduct]);

  const displayTree = (() => {
    if (activeProduct) return getProductTree(tree, activeProduct.slug);
    try {
      const last = sessionStorage.getItem("lastActiveProduct");
      if (last) return getProductTree(tree, last);
    } catch {}
    return tree;
  })();

  const handleNavigation = (title: string, path: string) => {
    setOpenMobile(false);
    trackEvent("nav_sidebar_item_clicked", {
      item_type: "page",
      item_title: title,
      destination_path: path,
    });
    trackNavigation("sidebar", path);
  };

  const handleFolderToggle = (folderName: string) => {
    trackEvent("nav_sidebar_item_clicked", {
      item_type: "folder",
      item_title: folderName,
    });
  };

  // Check if a node or its children contain the active path
  const isNodeActive = (node: Node): boolean => {
    if (node.type === "page") {
      return pathname === node.url || pathname.startsWith(`${node.url}/`);
    }
    if (node.type === "folder") {
      if (
        node.index &&
        (pathname === node.index.url ||
          pathname.startsWith(`${node.index.url}/`))
      ) {
        return true;
      }
      return node.children.some(isNodeActive);
    }
    return false;
  };

  // Recursive render function for tree nodes
  const renderNode = (node: Node, depth = 0): React.ReactNode => {
    if (node.type === "page") {
      const isActive = pathname === node.url;
      return (
        <SidebarItem
          key={node.$id ?? node.url}
          item={node}
          isActive={isActive}
          onNavigate={handleNavigation}
        />
      );
    }

    if (node.type === "folder") {
      const folderId = node.$id ?? `folder-${node.name}`;
      const hasChildren = node.children.length > 0;
      const isActive = node.index ? pathname === node.index.url : false;
      const shouldExpand = isNodeActive(node);

      // Folder with only index, no children - render as a simple item
      if (!hasChildren && node.index) {
        return (
          <SidebarItem
            key={folderId}
            item={node.index}
            isActive={isActive}
            onNavigate={handleNavigation}
          />
        );
      }

      // If no index page, link to the first child page
      const firstChildUrl =
        node.children[0]?.type === "page"
          ? node.children[0].url
          : node.children[0]?.type === "folder"
            ? node.children[0].index?.url
            : undefined;
      const folderHref = node.index?.url ?? firstChildUrl;

      return (
        <SidebarFolder
          key={folderId}
          name={node.name?.toString() ?? ""}
          defaultExpanded={shouldExpand}
          isActive={isActive}
          href={folderHref}
          onToggle={handleFolderToggle}
          onNavigate={handleNavigation}
        >
          {node.children.map((child) => renderNode(child, depth + 1))}
        </SidebarFolder>
      );
    }

    if (node.type === "separator") {
      if (!node.name) {
        return (
          <div
            key={node.$id ?? "sep-line"}
            className="mx-4 my-4 h-px bg-border"
          />
        );
      }
      return (
        <div
          key={node.$id ?? `sep-${node.name}`}
          className="px-4 pt-6 pb-2 text-xs font-semibold uppercase tracking-wider text-sidebar-item-foreground"
        >
          {node.name}
        </div>
      );
    }

    return null;
  };

  return (
    <Sidebar
      className="w-75 flex-col justify-between overflow-hidden bg-sidebar-background border-r border-border p-6 ui-16"
      collapsible="offcanvas"
      side="left"
      {...props}
    >
      <SidebarContent className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden">
        <div className="flex flex-col gap-1 min-w-0 pt-4">
          {displayTree.children.map((node) => renderNode(node, 0))}
        </div>
      </SidebarContent>
      <SidebarFooter className="border-t border-border px-2 py-4">
        <div className="flex flex-col gap-1">
          <Link
            href="/docs/ai-features"
            onClick={() => {
              setOpenMobile(false);
              trackEvent("nav_sidebar_item_clicked", {
                item_type: "page",
                item_title: "AI-Friendly Features",
                destination_path: "/docs/ai-features",
              });
              trackNavigation("sidebar", "/docs/ai-features");
            }}
            className={cn(
              "flex h-10 w-full min-w-0 items-center gap-2 px-4 py-2.5 text-base transition-colors",
              pathname === "/docs/ai-features"
                ? "bg-sidebar-item-background-active text-sidebar-item-foreground-active"
                : "text-sidebar-item-foreground hover:bg-sidebar-item-background-hover",
            )}
          >
            <Sparkle size={18} className="shrink-0" />
            AI-Friendly Features
          </Link>
          <Link
            href="/docs/feedback"
            onClick={() => {
              setOpenMobile(false);
              trackEvent("nav_sidebar_item_clicked", {
                item_type: "page",
                item_title: "Send us Feedback",
                destination_path: "/docs/feedback",
              });
              trackNavigation("sidebar", "/docs/feedback");
            }}
            className={cn(
              "flex h-10 w-full min-w-0 items-center gap-2 px-4 py-2.5 text-base transition-colors",
              pathname === "/docs/feedback"
                ? "bg-sidebar-item-background-active text-sidebar-item-foreground-active"
                : "text-sidebar-item-foreground hover:bg-sidebar-item-background-hover",
            )}
          >
            <Envelope size={18} className="shrink-0" />
            Send us Feedback
          </Link>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
