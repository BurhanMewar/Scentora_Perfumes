import { Bodoni_Moda, Jost } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppearanceProvider } from "@/components/admin/appearance";
import { PREPAINT_SCRIPT } from "@/components/admin/appearance/store";
import { APPEARANCE_CSS } from "@/components/admin/appearance/styles";
import { I18N_NAMESPACES } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getRequestLanguage, loadTranslationBundle } from "@/i18n/server";

const display = Bodoni_Moda({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cms-display" });
const body = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-cms-body" });

/** Tab title in the staff member's language (same cached bundle the layout loads). */
export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();
  const bundle = await loadTranslationBundle(language.code, [I18N_NAMESPACES.ADMIN]);
  return { title: bundle?.namespaces.admin?.["meta.title"] ?? "Admin | Scentub" };
}

/**
 * Fonts, translations (admin namespace) and personal appearance for the CMS.
 * The inline script applies the saved theme/accent/density before first paint; the provider keeps it in sync.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const language = await getRequestLanguage();
  const bundle = await loadTranslationBundle(language.code, [I18N_NAMESPACES.ADMIN]);
  return (
    <div className={`${display.variable} ${body.variable} font-[family-name:var(--font-cms-body)]`}>
      <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
      <style dangerouslySetInnerHTML={{ __html: APPEARANCE_CSS }} />
      <I18nProvider lang={language.code} dir={language.dir} namespaces={[I18N_NAMESPACES.ADMIN]} initial={bundle}>
        <AppearanceProvider>{children}</AppearanceProvider>
      </I18nProvider>
    </div>
  );
}
