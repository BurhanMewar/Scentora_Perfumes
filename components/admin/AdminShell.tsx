"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { selectCmsAuth, visibleMenu } from "@/slice/CmsAuthSlice";
import { useAppSelector } from "@/store/hooks";
import { BreadcrumbProvider, adminHref } from "./breadcrumbs";
import { useAppearance } from "./appearance";
import AppearancePanel from "./appearance/AppearancePanel";
import ChangePasswordDrawer from "./ChangePasswordDrawer";
import BrandLoader from "./BrandLoader";
import { useAdminT } from "./i18n";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

export { adminHref };

/** Theme-aware canvas colour (see appearance/styles.ts); pair it with <CanvasBackdrop />. */
export const CMS_CANVAS = "cms-canvas";

/**
 * Depth behind the glass: soft blurred gold / champagne / rose blobs and faint perfume-mist swirls,
 * fixed to the viewport so the cards' backdrop blur has something to blur.
 */
export function CanvasBackdrop() {
  return (
    <div aria-hidden="true" className="cms-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="cms-backdrop-wash absolute inset-0" />
      <span className="cms-blob absolute -start-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#E8B64A]/30 blur-[90px]" />
      <span className="cms-blob absolute end-[-120px] top-[18%] h-[460px] w-[460px] rounded-full bg-[#E9C7BE]/45 blur-[100px]" />
      <span className="cms-blob absolute bottom-[-160px] start-[30%] h-[480px] w-[560px] rounded-full bg-[#E9D9B6]/60 blur-[110px]" />
      <span className="cms-blob absolute bottom-[10%] end-[12%] h-[260px] w-[260px] rounded-full bg-[#B08D57]/20 blur-[80px]" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.22]" preserveAspectRatio="none" viewBox="0 0 1200 800">
        <path d="M-40 620 C 180 520, 320 700, 560 600 S 940 420, 1240 520" fill="none" stroke="#C9A86A" strokeWidth="1.2" />
        <path d="M-40 680 C 220 600, 360 760, 620 660 S 980 500, 1240 600" fill="none" stroke="#E9D9B6" strokeWidth="1" />
        <path d="M200 -20 C 260 140, 120 240, 240 380" fill="none" stroke="#E9D9B6" strokeWidth="1" />
      </svg>
    </div>
  );
}

/**
 * CMS frame: guards the session, floating sidebar (built from the staff permission tree; brand pinned on
 * top, only the menu scrolls) and a floating top bar. Desktop: the frame is fixed to the viewport — sidebar
 * and top bar never move; only <main> (or a list page's table box) scrolls. Below lg the page scrolls
 * normally with a sticky top bar.
 */
export default function AdminShell({ children }: { children: ReactNode }) {
  const t = useAdminT();
  const router = useRouter();
  const pathname = usePathname() ?? "/admin";
  const { permissions, isAuthenticated, isInitialized } = useAppSelector(selectCmsAuth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { prefs, set } = useAppearance();
  // The rail is part of the staff member's appearance preferences (same as the panel's Sidebar option).
  const collapsed = prefs.sidebar === "collapsed";
  const menu = useMemo(() => visibleMenu(permissions), [permissions]);

  useEffect(() => {
    if (isInitialized && !isAuthenticated) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
  }, [isInitialized, isAuthenticated, pathname, router]);

  const toggleCollapsed = () => set({ sidebar: collapsed ? "expanded" : "collapsed" });

  if (!isInitialized || !isAuthenticated) {
    return (
      <main className={`relative grid min-h-screen place-items-center ${CMS_CANVAS} font-[family-name:var(--font-cms-body)]`}>
        <CanvasBackdrop />
        <BrandLoader label={isInitialized ? t("shell.redirect_sign_in", "Taking you to sign in") : t("shell.preparing", "Preparing your console")} subtitle={t("shell.admin_console", "Admin console")} />
      </main>
    );
  }

  return (
    <BreadcrumbProvider>
      <div className={`relative flex min-h-screen flex-col gap-4 p-3 font-[family-name:var(--font-cms-body)] text-[13px] text-[#0B0B0B] sm:p-4 lg:fixed lg:inset-0 lg:flex-row lg:overflow-hidden ${CMS_CANVAS}`}>
        <CanvasBackdrop />
        {menuOpen ? <button type="button" aria-label={t("shell.close_menu", "Close menu")} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[55] bg-[#3A2E1C]/25 backdrop-blur-[3px] lg:hidden" /> : null}
        <Sidebar menu={menu} pathname={pathname} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <div className="relative z-[1] flex min-w-0 flex-1 flex-col gap-4 lg:min-h-0">
          <TopBar onMenu={() => setMenuOpen((o) => !o)} menuOpen={menuOpen} onChangePassword={() => setPasswordOpen(true)} onAppearance={() => setAppearanceOpen(true)} />
          <main className="relative flex flex-col pb-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:pe-1 [scrollbar-color:#E2D6BF_transparent] [scrollbar-width:thin]">{children}</main>
        </div>
      </div>
      {passwordOpen ? <ChangePasswordDrawer onClose={() => setPasswordOpen(false)} /> : null}
      {appearanceOpen ? <AppearancePanel onClose={() => setAppearanceOpen(false)} /> : null}
    </BreadcrumbProvider>
  );
}
