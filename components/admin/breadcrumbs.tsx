"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Crumb } from "@/components/ui/Breadcrumbs";
import { selectStaffPermissions } from "@/slice/CmsAuthSlice";
import { useAppSelector } from "@/store/hooks";
import type { PermissionNode } from "@/types/models";
import { type TFunction, useAdminT } from "./i18n";

/** Permission-task paths ("/products") live under /admin in this app; the dashboard is /admin itself. */
export function adminHref(path: string | null) {
  if (!path || path === "/dashboard") return "/admin";
  return `/admin${path}`;
}

/** Menu / screen name of a permission task in the UI language: `nav.task.<code>`, the API's name as fallback. */
export function taskName(t: TFunction, node: Pick<PermissionNode, "code" | "name">) {
  return node.code ? t(`nav.task.${node.code.toLowerCase()}`, node.name) : node.name;
}

/** `const name = useTaskName(); name(node)`. */
export function useTaskName() {
  const t = useAdminT();
  return (node: Pick<PermissionNode, "code" | "name">) => taskName(t, node);
}

interface Trail {
  /** Dashboard › group › screen › detail. */
  items: Crumb[];
  /** Menu group of the current screen (e.g. "Catalog"), used to drop a duplicate eyebrow. */
  group: string | null;
}

const CrumbContext = createContext<{ crumb: string | null; setCrumb: (label: string | null) => void }>({ crumb: null, setCrumb: () => undefined });

/** Holds the page-supplied last crumb (product name, order number…) for the shell's breadcrumb bar. */
export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [crumb, setCrumb] = useState<string | null>(null);
  const pathname = usePathname();
  // A new route starts without a detail crumb until its page provides one.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setCrumb(null);
  }
  const value = useMemo(() => ({ crumb, setCrumb }), [crumb]);
  return <CrumbContext.Provider value={value}>{children}</CrumbContext.Provider>;
}

/** Pages call this (via PageHeader's `crumb`) to name the current record in the trail. */
export function useSetCrumb(label: string | null | undefined) {
  const { setCrumb } = useContext(CrumbContext);
  useEffect(() => {
    if (label === undefined) return;
    setCrumb(label);
    return () => setCrumb(null);
  }, [label, setCrumb]);
}

/** Finds the menu leaf whose /admin href is the longest prefix of the current path, plus its group. */
function matchScreen(nodes: PermissionNode[], pathname: string) {
  let best: { node: PermissionNode; group: PermissionNode | null; href: string } | null = null;
  const visit = (list: PermissionNode[], group: PermissionNode | null) => {
    for (const node of list) {
      if (node.path) {
        const href = adminHref(node.path);
        const hit = href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
        if (hit && (!best || href.length > best.href.length)) best = { node, group, href };
      }
      if (node.children.length) visit(node.children, node.path ? group : node);
    }
  };
  visit(nodes, null);
  return best as { node: PermissionNode; group: PermissionNode | null; href: string } | null;
}

/** Breadcrumb trail for the current admin route, derived from the staff permission tree. */
export function useAdminTrail(): Trail {
  const pathname = usePathname() ?? "/admin";
  const permissions = useAppSelector(selectStaffPermissions);
  const { crumb } = useContext(CrumbContext);
  const t = useAdminT();

  return useMemo(() => {
    const dashboard = t("nav.task.dashboard", "Dashboard");
    const home: Crumb = { label: dashboard, href: "/admin" };
    if (pathname === "/admin") return { items: [{ label: dashboard }], group: null };
    const match = matchScreen(permissions, pathname);
    if (!match) return { items: [home, { label: crumb ?? t("breadcrumbs.page", "Page") }], group: null };
    const items: Crumb[] = [home];
    const groupName = match.group ? taskName(t, match.group) : null;
    if (groupName) items.push({ label: groupName });
    const isScreen = pathname === match.href;
    const screen = taskName(t, match.node);
    items.push(isScreen && !crumb ? { label: screen } : { label: screen, href: match.href });
    if (!isScreen || crumb) items.push({ label: crumb ?? t("breadcrumbs.details", "Details") });
    return { items, group: groupName };
  }, [pathname, permissions, crumb, t]);
}
