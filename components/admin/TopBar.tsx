"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Bell, Check, ChevronDown, KeyRound, Palette, LogOut, Menu, MessageSquare, Package, RefreshCw, Search, ShoppingBag, Star, Store, UserRound } from "lucide-react";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Select from "@/components/ui/Select";
import { CMS_CACHE_ENDPOINTS } from "@/constants/apiConstants";
import { logoutStaff, selectCmsAuth } from "@/slice/CmsAuthSlice";
import { proxyService } from "@/utils/proxyService";
import {
  DASHBOARD_PERIODS,
  type DashboardDays,
  clearSearch,
  fetchDashboard,
  searchCms,
  selectDashboard,
  selectDashboardDays,
  selectIsSearching,
  selectSearchResults,
} from "@/slice/DashboardSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAdminTrail } from "./breadcrumbs";
import { adminLocale, useAdminT } from "./i18n";
import LanguageMenu from "./LanguageMenu";
import { StatusBadge, formatMoney, glass } from "./ui";
import { useCan } from "./useCan";

/** Closes a popover on outside click or Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && closeRef.current();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, ref]);
}

const popover = "cms-popover absolute end-0 top-[calc(100%+10px)] z-50 rounded-2xl p-2 text-[13px]";

const shortDate = (d: Date) => d.toLocaleDateString(adminLocale(), { day: "numeric", month: "short" });
function periodRange(days: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - (days - 1));
  return `${shortDate(from)} – ${shortDate(to)}`;
}

// ------------------------------------------------------------------ search

function GlobalSearch() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const results = useAppSelector(selectSearchResults);
  const isSearching = useAppSelector(selectIsSearching);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useDismiss(boxRef, open, () => setOpen(false));

  // Ctrl/⌘+K focuses the search from anywhere in the console.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      dispatch(clearSearch());
      return;
    }
    const timer = setTimeout(() => void dispatch(searchCms(term)), 250);
    return () => clearTimeout(timer);
  }, [dispatch, q]);

  const groups = useMemo(() => {
    if (!results) return [];
    return [
      { key: "orders", label: t("topbar.search.orders", "Orders"), icon: ShoppingBag, items: (results.orders ?? []).map((o) => ({ id: o.id, href: `/admin/orders/${o.id}`, title: o.order_number, sub: [o.customer_name ?? o.customer_email, o.total ?? o.total_amount ? formatMoney(o.total ?? o.total_amount) : null].filter(Boolean).join(" · "), status: o.status })) },
      { key: "products", label: t("topbar.search.products", "Products"), icon: Package, items: (results.products ?? []).map((p) => ({ id: p.id, href: `/admin/products/${p.id}`, title: p.name, sub: [p.matched_sku ? t("topbar.search.sku", "SKU {sku}", { sku: p.matched_sku }) : p.model_no, p.price ? formatMoney(p.price) : null].filter(Boolean).join(" · "), status: undefined })) },
      { key: "customers", label: t("topbar.search.customers", "Customers"), icon: UserRound, items: (results.customers ?? []).map((c) => ({ id: c.id, href: `/admin/customers/${c.id}`, title: c.name || c.email, sub: c.email, status: undefined })) },
    ].filter((g) => g.items.length);
  }, [results, t]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };
  const showPanel = open && q.trim().length >= 2;

  return (
    <div ref={boxRef} className="relative w-full min-w-0 max-w-md">
      <label className="flex h-11 items-center gap-2.5 rounded-xl border border-[#EFE5D2] bg-white/80 px-3.5 text-[13px] transition focus-within:border-[#B08D57] focus-within:bg-white">
        <Search className="h-4 w-4 shrink-0 text-[#8F8676]" aria-hidden="true" />
        <span className="sr-only">{t("topbar.search.label", "Search orders, products, customers")}</span>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => (setQ(e.target.value), setOpen(true))}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && groups[0]?.items[0]) go(groups[0].items[0].href);
          }}
          placeholder={t("topbar.search.placeholder", "Search orders, products, customers…")}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#A39A8A]"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="cms-search-results"
          aria-autocomplete="list"
        />
        <kbd className="hidden shrink-0 rounded-md border border-[#E2D6BF] bg-[#FBF7EF] px-1.5 py-0.5 text-[10px] font-medium text-[#8F8676] sm:block">⌘K</kbd>
      </label>
      {showPanel ? (
        <div id="cms-search-results" className={`${popover} start-0 end-auto w-full min-w-[min(320px,calc(100vw-24px))] max-h-[60vh] overflow-y-auto`}>
          {isSearching && !groups.length ? <p className="px-3 py-3 text-[#8F8676]">{t("topbar.search.searching", "Searching…")}</p> : null}
          {!isSearching && results && !groups.length ? <p className="px-3 py-3 text-[#8F8676]">{t("topbar.search.no_results", "Nothing matches “{query}”.", { query: q.trim() })}</p> : null}
          {groups.map((g) => (
            <div key={g.key} className="py-1">
              <p className="flex items-center gap-2 px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A6A35]">
                <g.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {g.label}
              </p>
              {g.items.map((item) => (
                <button key={item.id} type="button" onClick={() => go(item.href)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start hover:bg-[#FBF5EA]">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-[#0B0B0B]">{item.title}</span>
                    {item.sub ? <span className="block truncate text-xs text-[#8F8676]">{item.sub}</span> : null}
                  </span>
                  {item.status ? <StatusBadge status={item.status} /> : null}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------ chips, period, alerts, user

function StatChip({ href, icon, label, value, tone }: { href: string; icon: ReactNode; label: string; value: number; tone: string }) {
  return (
    <Link href={href} className="flex h-11 items-center gap-2.5 rounded-xl border border-[#EFE5D2] bg-white/70 px-3 text-[13px] transition hover:border-[#B08D57]">
      <span className={`grid h-7 w-7 place-items-center rounded-lg ${tone}`} aria-hidden="true">{icon}</span>
      <span className="leading-tight">
        <span className="block text-[10px] uppercase tracking-[0.14em] text-[#8F8676]">{label}</span>
        <span className="block font-semibold text-[#0B0B0B]">{value.toLocaleString("en-GB")}</span>
      </span>
    </Link>
  );
}

function PeriodSelect() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const days = useAppSelector(selectDashboardDays);
  return (
    <Select
      aria-label={t("topbar.period", "Dashboard period")}
      size="md"
      className="w-[168px]"
      value={String(days)}
      onChange={(v) => v && void dispatch(fetchDashboard(Number(v) as DashboardDays))}
      options={DASHBOARD_PERIODS.map((d) => ({ value: String(d), label: t("topbar.last_days", "Last {days} days", { days: d }), description: periodRange(d) }))}
      searchable={false}
    />
  );
}

function AlertsBell() {
  const t = useAdminT();
  const summary = useAppSelector(selectDashboard);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  const a = summary?.alerts;
  const items = summary
    ? [
        { label: t("topbar.alerts.pending_orders", "Orders awaiting action"), count: a?.pending_orders ?? summary.awaiting_action, href: "/admin/orders?status=PENDING", icon: ShoppingBag, tone: "bg-[#FDF1DA] text-[#8A4B0B]" },
        { label: t("topbar.alerts.low_stock", "Sizes low on stock"), count: a?.low_stock ?? summary.low_stock.length, href: "/admin/inventory?low_stock=1", icon: AlertTriangle, tone: "bg-[#FBE7E5] text-[#A3271B]" },
        { label: t("topbar.alerts.pending_reviews", "Reviews to moderate"), count: a?.pending_reviews ?? summary.pending_reviews, href: "/admin/reviews", icon: Star, tone: "bg-[#F6EEDD] text-[#8A6A35]" },
        { label: t("topbar.alerts.new_inquiries", "New inquiries"), count: a?.new_inquiries ?? summary.new_inquiries, href: "/admin/contact-inquiries", icon: MessageSquare, tone: "bg-[#E8F0FB] text-[#1D4F91]" },
      ]
    : [];
  const total = items.reduce((n, i) => n + i.count, 0);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={total ? t("topbar.alerts.aria_count", "Alerts ({count})", { count: total }) : t("topbar.alerts.aria", "Alerts")} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="relative grid h-11 w-11 place-items-center rounded-xl border border-[#EFE5D2] bg-white/70 text-[#4A443B] transition hover:border-[#B08D57]">
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {total ? <span className="absolute end-2.5 top-2.5 h-2 w-2 rounded-full bg-[#D8432F] ring-2 ring-white" aria-hidden="true" /> : null}
      </button>
      {open ? (
        <div className={`${popover} w-72`}>
          <p className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A6A35]">{t("topbar.alerts.title", "Needs attention")}</p>
          {items.length ? (
            items.map((i) => (
              <Link key={i.label} href={i.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-[#FBF5EA]">
                <span className={`grid h-8 w-8 place-items-center rounded-lg ${i.tone}`} aria-hidden="true"><i.icon className="h-4 w-4" /></span>
                <span className="flex-1">{i.label}</span>
                <span className={`font-semibold ${i.count ? "text-[#0B0B0B]" : "text-[#B5AC9C]"}`}>{i.count}</span>
              </Link>
            ))
          ) : (
            <p className="px-3 py-3 text-[#8F8676]">{t("topbar.alerts.empty", "No alerts available.")}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function UserMenu({ onChangePassword, onAppearance }: { onChangePassword: () => void; onAppearance: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user, role } = useAppSelector(selectCmsAuth);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  const name = user?.name || user?.email || t("topbar.user.staff", "Staff");

  async function signOut() {
    await dispatch(logoutStaff());
    router.replace("/admin/login");
  }

  // Clear cache: empties the API's in-memory cache (and, via the proxy, the web server's cached data).
  const canClearCache = useCan("SITE_SETTINGS").update;
  const [cacheState, setCacheState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function clearCache() {
    setCacheState("busy");
    const result = await proxyService.post(CMS_CACHE_ENDPOINTS.CLEAR, {}).catch(() => null);
    setCacheState(result?.success ? "done" : "error");
    setTimeout(() => setCacheState("idle"), 3000);
  }

  const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start hover:bg-[#FBF5EA]";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)} className="flex h-11 items-center gap-2.5 rounded-xl border border-[#EFE5D2] bg-white/70 py-1 ps-1.5 pe-2.5 transition hover:border-[#B08D57]">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#E9D9B6] to-[#B08D57] font-[family-name:var(--font-cms-display)] text-sm text-white">{name.slice(0, 1).toUpperCase()}</span>
        <span className="hidden text-start leading-tight md:block">
          <span className="block max-w-[140px] truncate text-[13px] font-medium text-[#0B0B0B]">{name}</span>
          <span className="block text-[11px] text-[#8A6A35]">{role?.name ?? t("topbar.user.no_role", "No role")}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-[#8F8676]" aria-hidden="true" />
      </button>
      {open ? (
        <div role="menu" className={`${popover} w-64`}>
          <div className="border-b border-[#EFE5D2] px-3 pb-3 pt-2">
            <p className="font-medium text-[#0B0B0B]">{name}</p>
            <p className="truncate text-xs text-[#8F8676]">{user?.email}</p>
          </div>
          <div className="pt-1">
            <Link role="menuitem" href="/admin/profile" onClick={() => setOpen(false)} className={item}>
              <UserRound className="h-4 w-4 text-[#8A6A35]" aria-hidden="true" />
              <span className="flex-1">{t("topbar.user.profile", "My profile")}</span>
              <span aria-hidden="true" className="text-[#B5AC9C] rtl:-scale-x-100">→</span>
            </Link>
            <button role="menuitem" type="button" onClick={() => (setOpen(false), onAppearance())} className={item}>
              <Palette className="h-4 w-4 text-[#8A6A35]" aria-hidden="true" />
              {t("topbar.user.appearance", "Appearance")}
            </button>
            <button role="menuitem" type="button" onClick={() => (setOpen(false), onChangePassword())} className={item}>
              <KeyRound className="h-4 w-4 text-[#8A6A35]" aria-hidden="true" />
              {t("topbar.user.change_password", "Change password")}
            </button>
            <a role="menuitem" href="/" target="_blank" rel="noreferrer" className={item}>
              <Store className="h-4 w-4 text-[#8A6A35]" aria-hidden="true" />
              <span className="flex-1">{t("topbar.user.storefront", "Storefront")}</span>
              <span aria-hidden="true" className="text-[#B5AC9C]">↗</span>
            </a>
            {canClearCache ? (
              <button role="menuitem" type="button" onClick={clearCache} disabled={cacheState === "busy"} aria-live="polite" className={`${item} disabled:opacity-60`}>
                {cacheState === "done" ? (
                  <Check className="h-4 w-4 text-[#1F6B3A]" aria-hidden="true" />
                ) : (
                  <RefreshCw className={`h-4 w-4 text-[#8A6A35] ${cacheState === "busy" ? "animate-spin" : ""}`} aria-hidden="true" />
                )}
                <span className={`flex-1 ${cacheState === "done" ? "text-[#1F6B3A]" : cacheState === "error" ? "text-[#A3271B]" : ""}`}>
                  {cacheState === "busy"
                    ? t("topbar.user.clearing_cache", "Clearing cache…")
                    : cacheState === "done"
                      ? t("topbar.user.cache_cleared", "Cache cleared")
                      : cacheState === "error"
                        ? t("topbar.user.cache_clear_failed", "Couldn't clear the cache. Try again")
                        : t("topbar.user.clear_cache", "Clear cache")}
                </span>
              </button>
            ) : null}
            <button role="menuitem" type="button" onClick={signOut} className={`${item} text-[#A3271B]`}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t("topbar.user.sign_out", "Sign out")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Floating top bar: search, quick stats, period, alerts and the user menu, with the breadcrumb trail below. */
export default function TopBar({ onMenu, menuOpen, onChangePassword, onAppearance }: { onMenu: () => void; menuOpen: boolean; onChangePassword: () => void; onAppearance: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const summary = useAppSelector(selectDashboard);
  const canDashboard = useCan("DASHBOARD").view;
  const { items } = useAdminTrail();

  // Quick stats and alerts come from the dashboard summary; load it once for the whole console.
  useEffect(() => {
    if (canDashboard && !summary) void dispatch(fetchDashboard());
  }, [dispatch, canDashboard, summary]);

  const orders = summary ? (summary.sales?.orders ?? summary.orders) : null;
  const lowStock = summary ? (summary.alerts?.low_stock ?? summary.inventory?.low_stock ?? summary.low_stock.length) : null;
  const pending = summary ? (summary.alerts?.pending_orders ?? summary.awaiting_action) : null;

  return (
    <header className={`${glass} sticky top-0 z-50 shrink-0 px-3 py-2.5 lg:relative lg:px-4`}>
      <div className="flex items-center gap-3">
        <button type="button" aria-label={t("topbar.menu", "Menu")} aria-expanded={menuOpen} onClick={onMenu} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#EFE5D2] bg-white/70 lg:hidden">
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <GlobalSearch />
        {summary ? (
          <div className="hidden items-center gap-2 2xl:flex">
            {orders !== null ? <StatChip href="/admin/orders" label={t("topbar.stat.orders", "Orders")} value={orders} icon={<ShoppingBag className="h-4 w-4" />} tone="bg-[#F6EEDD] text-[#8A6A35]" /> : null}
            {lowStock !== null ? <StatChip href="/admin/inventory?low_stock=1" label={t("topbar.stat.low_stock", "Low stock")} value={lowStock} icon={<AlertTriangle className="h-4 w-4" />} tone="bg-[#FBE7E5] text-[#A3271B]" /> : null}
            {pending !== null ? <StatChip href="/admin/orders?status=PENDING" label={t("topbar.stat.pending", "Pending")} value={pending} icon={<Package className="h-4 w-4" />} tone="bg-[#FDF1DA] text-[#8A4B0B]" /> : null}
          </div>
        ) : null}
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {canDashboard ? (
            <div className="hidden md:block">
              <PeriodSelect />
            </div>
          ) : null}
          <LanguageMenu />
          {canDashboard ? <AlertsBell /> : null}
          <UserMenu onChangePassword={onChangePassword} onAppearance={onAppearance} />
        </div>
      </div>
      <div className="mt-2 border-t border-[#F3EBDC] px-1 pt-2">
        <Breadcrumbs variant="admin" items={items} className="min-w-0 truncate" />
      </div>
    </header>
  );
}
