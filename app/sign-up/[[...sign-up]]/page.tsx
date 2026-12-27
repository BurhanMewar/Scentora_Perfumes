import { redirect } from "next/navigation";

/** Legacy Clerk route: customers now sign up with the Scentora account at /account/register. */
export default async function Page({ searchParams }: { searchParams: Promise<{ redirect_url?: string | string[] }> }) {
  const raw = (await searchParams).redirect_url;
  const next = Array.isArray(raw) ? raw[0] : raw;
  redirect(next && next.startsWith("/") && !next.startsWith("//") ? `/account/register?next=${encodeURIComponent(next)}` : "/account/register");
}
