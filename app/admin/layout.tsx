import { Bodoni_Moda, Jost } from "next/font/google";
import type { ReactNode } from "react";
import { AppearanceProvider } from "@/components/admin/appearance";
import { PREPAINT_SCRIPT } from "@/components/admin/appearance/store";
import { APPEARANCE_CSS } from "@/components/admin/appearance/styles";

const display = Bodoni_Moda({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cms-display" });
const body = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-cms-body" });

export const metadata = { title: "Admin | Scentora" };

/**
 * Fonts and personal appearance for the CMS (and the legacy admin, which ignores them).
 * The inline script applies the saved theme/accent/density before first paint; the provider keeps it in sync.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} ${body.variable} font-[family-name:var(--font-cms-body)]`}>
      <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      <style dangerouslySetInnerHTML={{ __html: APPEARANCE_CSS }} />
      <AppearanceProvider>{children}</AppearanceProvider>
    </div>
  );
}
