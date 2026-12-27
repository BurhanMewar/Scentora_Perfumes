import { Bodoni_Moda, Jost } from "next/font/google";
import "./globals.css";
import "@/bones/registry";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteShell from "@/components/layout/SiteShell";
import { StoreProvider } from "@/store/Provider";

const display = Bodoni_Moda({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-bodoni" });
// Jost is a variable font: loading it without a weight list serves one file for every weight (300–500 used),
// which avoids the Turbopack "next/font/google queries have exactly one entry" build error.
const sans = Jost({ subsets: ["latin"], variable: "--font-jost" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Scentora Parfums | Timeless scents, lasting impressions",
  description: "Rare oud, amber and florals in hand-finished bottles. Free delivery and cash on delivery across Kuwait.",
  openGraph: {
    title: "Scentora Parfums",
    description: "Rare oud, amber and florals in hand-finished bottles.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
      <body className="text-ink">
        <StoreProvider>
          <SiteShell>{children}</SiteShell>
        </StoreProvider>
      </body>
    </html>
  );
}
