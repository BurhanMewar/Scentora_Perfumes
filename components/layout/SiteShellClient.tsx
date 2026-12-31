"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import CartDrawer from "@/components/store/CartDrawer";
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import MobileTabBar from "@/components/store/MobileTabBar";
import { StoreBackdrop } from "@/components/store/ui";
import { useT } from "@/i18n/I18nProvider";

/**
 * Storefront frame: warm champagne canvas with fixed glows, floating glass header, bag drawer, footer and
 * (mobile) the bottom tab bar, whose height is reserved at the bottom so it never covers content.
 * The CMS under /admin has its own frame.
 */
export default function SiteShellClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const t = useT("storefront");
  if (pathname?.startsWith("/admin")) return <>{children}</>;

  return (
    <div className="sf-root relative isolate flex min-h-screen flex-col overflow-x-clip pb-[var(--sf-tabbar-h)]">
      <StoreBackdrop />
      <div className="relative z-[1] flex min-h-screen flex-col">
        <a href="#sf-main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-white focus:px-5 focus:py-3 focus:text-[13px]">
          {t("common.skip_to_content", "Skip to content")}
        </a>
        <Header />
        <CartDrawer />
        <div id="sf-main" className="flex-1">
          {children}
        </div>
        <Footer />
        <MobileTabBar />
      </div>
    </div>
  );
}
