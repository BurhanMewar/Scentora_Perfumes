import type { Metadata } from "next";
import { getServerT } from "@/i18n/server-t";
import LogoutView from "./LogoutView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT("storefront");
  return {
    title: t("meta.logout_title", "Sign Out | Scentub"),
    description: t("meta.logout_description", "Sign out of your Scentub account."),
  };
}

export default function LogoutPage() {
  return <LogoutView />;
}
