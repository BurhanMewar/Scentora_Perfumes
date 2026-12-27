/**
 * Kuwaiti dinar helpers. KWD is shown with 3 decimals ("KWD 120.000").
 * Amounts arrive as numbers or as strings ("120.00", "KWD 120.000").
 */
const KWD_DECIMALS = 3;
const NON_NUMERIC = /[^0-9.-]/g;

const kwdFormatter = new Intl.NumberFormat("en-KW", {
  minimumFractionDigits: KWD_DECIMALS,
  maximumFractionDigits: KWD_DECIMALS,
});

/** "120", 120 or "KWD 120.000" → 120. Anything unparseable becomes 0. */
export function parseCurrencyAmount(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const parsed = Number(String(value).replace(NON_NUMERIC, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** 120 → "KWD 120.000". */
export function formatKwd(value: string | number | null | undefined): string {
  return `KWD ${kwdFormatter.format(parseCurrencyAmount(value))}`;
}
