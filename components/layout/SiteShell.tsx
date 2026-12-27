import type { ReactNode } from "react";
import SiteShellClient from "@/components/layout/SiteShellClient";

/** Site settings (promo text, contact details) now come from the API through the content slice. */
export default function SiteShell({ children }: { children: ReactNode }) {
  return <SiteShellClient>{children}</SiteShellClient>;
}
