import { redirect } from "next/navigation";

type Params = { next?: string | string[]; redirect_url?: string | string[] };

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

/** Old sign-up URL: shoppers now use the Scentora account at /account/register (keeps a same-site ?next=). */
export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const next = first(params.next) ?? first(params.redirect_url);
  redirect(next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? `/account/register?next=${encodeURIComponent(next)}` : "/account/register");
}
