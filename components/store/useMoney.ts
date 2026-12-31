"use client";

import { useCallback } from "react";
import { useLanguage, useT } from "@/i18n/I18nProvider";
import { formatAmount } from "./format";

/**
 * Localised price formatter: `const money = useMoney(); money(line.total)` → "KWD 12.500" / "12.500 د.ك".
 * Digits stay Latin in every language; the currency label and its position come from translations
 * (`common.currency_kwd`, `common.price`).
 */
export function useMoney() {
  const { lang } = useLanguage();
  const t = useT("storefront");
  return useCallback(
    (value: string | number | null | undefined) => {
      const amount = formatAmount(value, lang);
      if (!amount) return "";
      return t("common.price", "{currency} {amount}", { currency: t("common.currency_kwd", "KWD"), amount });
    },
    [lang, t],
  );
}

/** Latin-digit number formatting in the visitor's language (counts, ratings, quantities). */
export function useNumber() {
  const { lang } = useLanguage();
  return useCallback(
    (value: number, options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(lang, { numberingSystem: "latn", ...options }).format(value),
    [lang],
  );
}

/** Dates in the visitor's language with Latin digits, e.g. useDate()(order.created_at, { dateStyle: "medium" }). */
export function useDate() {
  const { lang } = useLanguage();
  return useCallback(
    (value: string | number | Date | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => {
      if (value === null || value === undefined || value === "") return "";
      const date = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(date.getTime())) return "";
      return new Intl.DateTimeFormat(lang, { numberingSystem: "latn", ...options }).format(date);
    },
    [lang],
  );
}
