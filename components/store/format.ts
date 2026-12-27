/** KWD with 3 decimals, e.g. "KWD 120.000". */
export function money(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "";
  return `KWD ${Number(value).toLocaleString("en-KW", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;
}

export const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/brands", label: "Brands" },
  { href: "/collections", label: "Collections" },
  { href: "/best-sellers", label: "Best Sellers" },
] as const;
