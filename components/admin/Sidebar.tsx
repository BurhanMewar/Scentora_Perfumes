"use client";

import Link from "next/link";
import { useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Store } from "lucide-react";
import type { PermissionNode } from "@/types/models";
import { adminHref, useTaskName } from "./breadcrumbs";
import { isRtlDocument, useAdminT } from "./i18n";
import { NavIcon } from "./navIcons";
import { glass } from "./ui";

const isActive = (href: string, pathname: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

type Tip = { label: string; top: number; left: number; rtl: boolean } | null;

/** Tooltip anchor beside a rail item: to its right in LTR, to its left in RTL (the rail sits on the right). */
function tipFor(label: string, el: HTMLElement): NonNullable<Tip> {
  const r = el.getBoundingClientRect();
  const rtl = isRtlDocument();
  return { label, top: r.top + r.height / 2, left: rtl ? r.left - 12 : r.right + 12, rtl };
}
type TipFn = (tip: Tip) => void;

function Leaf({ node, pathname, collapsed, onNavigate, onTip }: { node: PermissionNode; pathname: string; collapsed: boolean; onNavigate: () => void; onTip?: TipFn }) {
  const name = useTaskName()(node);
  const href = adminHref(node.path);
  const active = isActive(href, pathname);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? name : undefined}
      onMouseEnter={(e) => {
        if (!collapsed || !onTip) return;
        onTip(tipFor(name, e.currentTarget));
      }}
      onMouseLeave={() => onTip?.(null)}
      onFocus={(e) => {
        if (!collapsed || !onTip) return;
        onTip(tipFor(name, e.currentTarget));
      }}
      onBlur={() => onTip?.(null)}
      className={`group/item relative flex min-h-10 items-center gap-3 rounded-xl text-[13px] transition ${collapsed ? "justify-center px-0" : "px-3"} ${
        active ? "bg-[#F6EEDD] font-medium text-[#0B0B0B]" : "text-[#4A443B] hover:bg-[#FBF5EA] hover:text-[#0B0B0B]"
      }`}
    >
      {active ? <span className="absolute start-0 top-2 bottom-2 w-[3px] rounded-e-full bg-[#B08D57]" aria-hidden="true" /> : null}
      <NavIcon code={node.code} className={`h-[18px] w-[18px] shrink-0 ${active ? "text-[#8A6A35]" : "text-[#8F8676] group-hover/item:text-[#8A6A35]"}`} />
      {collapsed ? null : <span className="truncate">{name}</span>}
    </Link>
  );
}

function Group({ node, pathname, collapsed, onNavigate, onTip }: { node: PermissionNode; pathname: string; collapsed: boolean; onNavigate: () => void; onTip: TipFn }) {
  const name = useTaskName()(node);
  const containsActive = node.children.some((c) => isActive(adminHref(c.path), pathname));
  const [open, setOpen] = useState(true);
  const expanded = open || containsActive;
  if (collapsed) {
    return (
      <div className="mt-3 border-t border-[#EFE5D2] pt-3 first:mt-0 first:border-0 first:pt-0">
        {node.children.map((child) => (
          <Leaf key={child.permission_task_id} node={child} pathname={pathname} collapsed onNavigate={onNavigate} onTip={onTip} />
        ))}
      </div>
    );
  }
  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between px-3 pb-1.5 text-[10px] font-medium uppercase tracking-[0.24em] text-[#9A9182] hover:text-[#8A6A35]"
      >
        {name}
        <ChevronDown className={`h-3.5 w-3.5 transition ${expanded ? "" : "-rotate-90 rtl:rotate-90"}`} aria-hidden="true" />
      </button>
      {expanded ? (
        <div className="space-y-0.5">
          {node.children.map((child) => (
            <Leaf key={child.permission_task_id} node={child} pathname={pathname} collapsed={false} onNavigate={onNavigate} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Floating sidebar card: monogram + name pinned at the top, storefront link pinned at the bottom,
 * only the menu scrolls. `collapsed` shows an icon-only rail with tooltips.
 */
export default function Sidebar({
  menu,
  pathname,
  collapsed,
  onToggleCollapsed,
  open,
  onNavigate,
}: {
  menu: PermissionNode[];
  pathname: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  open: boolean;
  onNavigate: () => void;
}) {
  const dashboard = menu.find((m) => m.code === "DASHBOARD");
  const groups = menu.filter((m) => m.code !== "DASHBOARD");
  const [tip, setTip] = useState<Tip>(null);
  const t = useAdminT();

  return (
    <>
    <aside
      className={`${open ? "fixed inset-x-3 bottom-3 top-3 z-[60] flex" : "hidden"} ${glass} cms-glass-strong shrink-0 flex-col lg:relative lg:inset-auto lg:z-20 lg:flex lg:h-full lg:overflow-visible ${collapsed ? "lg:w-[76px]" : "lg:w-[264px]"} transition-[width] duration-200`}
    >
      <Link href="/admin" onClick={onNavigate} className={`flex shrink-0 items-center gap-3 border-b border-[#EFE5D2] py-5 ${collapsed ? "justify-center px-2" : "px-5"}`} aria-label={t("nav.brand_dashboard", "Scentub dashboard")}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#E9D9B6] via-[#C9A86A] to-[#8A6A35] font-[family-name:var(--font-cms-display)] text-lg text-white shadow-[0_8px_18px_-8px_rgba(138,106,53,0.9)] ring-4 ring-[#F6EEDD]">
          S
        </span>
        {collapsed ? null : (
          <span className="min-w-0">
            <span className="block font-[family-name:var(--font-cms-display)] text-[20px] leading-none text-[#0B0B0B]">Scentub</span>
            <span className="mt-1 block text-[11px] text-[#8A6A35]">{t("nav.tagline", "Fragrance, in harmony")}</span>
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? t("nav.expand_sidebar", "Expand sidebar") : t("nav.collapse_sidebar", "Collapse sidebar")}
        aria-pressed={collapsed}
        className="absolute -end-3 top-[34px] z-30 hidden h-6 w-6 place-items-center rounded-full border border-[#E2D6BF] bg-white text-[#8A6A35] shadow-md transition hover:border-[#B08D57] lg:grid"
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" /> : <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />}
      </button>

      <nav aria-label={t("nav.aria", "Admin menu")} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 [scrollbar-color:#E2D6BF_transparent] [scrollbar-width:thin] px-3`}>
        {dashboard ? <Leaf node={{ ...dashboard, children: [] }} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} onTip={setTip} /> : null}
        <div className={collapsed ? "mt-3 border-t border-[#EFE5D2] pt-3" : ""}>
          {groups.map((node) =>
            node.children.length ? (
              <Group key={node.permission_task_id} node={node} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} onTip={setTip} />
            ) : (
              <Leaf key={node.permission_task_id} node={node} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} onTip={setTip} />
            ),
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-[#EFE5D2] p-3">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          aria-label={collapsed ? t("nav.view_storefront", "View storefront") : undefined}
          className={`flex min-h-10 items-center gap-3 rounded-xl text-[13px] text-[#5E5A52] transition hover:bg-[#FBF5EA] hover:text-[#0B0B0B] ${collapsed ? "justify-center" : "px-3"}`}
        >
          <Store className="h-[18px] w-[18px] text-[#8F8676]" aria-hidden="true" />
          {collapsed ? null : (
            <>
              <span className="flex-1">{t("nav.view_storefront", "View storefront")}</span>
              <span aria-hidden="true">↗</span>
            </>
          )}
        </a>
      </div>
    </aside>
    {collapsed && tip && typeof document !== "undefined"
      ? createPortal(
          <span role="tooltip" style={{ top: tip.top, left: tip.left }} className={`pointer-events-none fixed z-[1000] -translate-y-1/2 ${tip.rtl ? "-translate-x-full" : ""} whitespace-nowrap rounded-lg bg-[#0B0B0B] px-2.5 py-1.5 text-xs text-white shadow-lg`}>
            {tip.label}
          </span>,
          document.body,
        )
      : null}
    </>
  );
}
