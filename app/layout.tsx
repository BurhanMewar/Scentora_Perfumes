import { Amiri, Bodoni_Moda, Jost, Tajawal } from "next/font/google";
import "./globals.css";
import "@/bones/registry";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteShell from "@/components/layout/SiteShell";
import { StoreProvider } from "@/store/Provider";
import { I18N_NAMESPACES } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getRequestLanguage, loadTranslationBundle } from "@/i18n/server";
import { getServerT } from "@/i18n/server-t";

const display = Bodoni_Moda({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-bodoni" });
// Jost is a variable font: loading it without a weight list serves one file for every weight (300–500 used),
// which avoids the Turbopack "next/font/google queries have exactly one entry" build error.
const sans = Jost({ subsets: ["latin"], variable: "--font-jost" });
// Arabic faces (used when <html lang="ar">, see globals.css); not preloaded, so English pages never download them.
const arabicDisplay = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-ar-display", preload: false });
const arabicSans = Tajawal({ subsets: ["arabic"], weight: ["300", "400", "500", "700"], variable: "--font-ar-sans", preload: false });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT(I18N_NAMESPACES.STOREFRONT);
  const { code } = await getRequestLanguage();
  return {
    metadataBase: new URL(siteUrl),
    title: t("meta.site_title", "Scentub Parfums | Timeless scents, lasting impressions"),
    description: t("meta.site_description", "Rare oud, amber and florals in hand-finished bottles. Free delivery and cash on delivery across Kuwait."),
    openGraph: {
      title: t("meta.og_title", "Scentub Parfums"),
      description: t("meta.og_description", "Rare oud, amber and florals in hand-finished bottles."),
      type: "website",
      locale: code,
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const language = await getRequestLanguage();
  const bundle = await loadTranslationBundle(language.code, [I18N_NAMESPACES.STOREFRONT]);
  return (
    <html
      lang={language.code}
      dir={language.dir}
      suppressHydrationWarning
      className={`${display.variable} ${sans.variable} ${arabicDisplay.variable} ${arabicSans.variable}`}
    >
      <body className="text-ink">
        <I18nProvider lang={language.code} dir={language.dir} explicit={language.explicit} namespaces={[I18N_NAMESPACES.STOREFRONT]} initial={bundle}>
          <StoreProvider>
            <SiteShell>{children}</SiteShell>
          </StoreProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
