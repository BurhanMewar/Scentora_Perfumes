/** Amount with 3 decimals and Latin digits in the given language, e.g. "120.000" (no currency). */
export function formatAmount(value: string | number | null | undefined, lang = "en") {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return new Intl.NumberFormat(lang, { numberingSystem: "latn", minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(number);
}

/**
 * KWD with 3 decimals, English only, e.g. "KWD 120.000". Storefront components use `useMoney()`
 * (components/store/useMoney.ts), which localises the currency label.
 */
export function money(value: string | number | null | undefined) {
  const amount = formatAmount(value, "en");
  return amount ? `KWD ${amount}` : "";
}

/** Fallback primary navigation (labels are translation keys) when the global layout is unavailable. */
export const NAV_LINKS = [
  { href: "/shop", key: "nav.shop", label: "Shop" },
  { href: "/brands", key: "nav.brands", label: "Brands" },
  { href: "/collections", key: "nav.collections", label: "Collections" },
  { href: "/best-sellers", key: "nav.best_sellers", label: "Best Sellers" },
] as const;

/** Country saved on new addresses. It is data (orders and delivery read it), so it is never translated. */
export const DEFAULT_COUNTRY = "Kuwait";
