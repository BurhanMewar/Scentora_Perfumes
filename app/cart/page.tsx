"use client";

import { ChevronDown, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Stepper } from "@/components/store/CartDrawer";
import { useMoney } from "@/components/store/useMoney";
import { useT } from "@/i18n/I18nProvider";
import { EmptyState, Notice, PageTitle, sf } from "@/components/store/ui";
import { removeCartItem, selectCart, selectCartIsLoading, selectCartPendingVariantId, updateCartItem } from "@/slice/CartSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import ScentLoader from "@/components/ui/ScentLoader";
import { usePageTexts } from "@/components/page-builder/usePageLayout";

const MAX_QTY = 10;

export default function CartPage() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector(selectCart);
  const isLoading = useAppSelector(selectCartIsLoading);
  const pending = useAppSelector(selectCartPendingVariantId);
  const blocked = cart.items.some((l) => !l.purchasable || !l.in_stock);
  const [summaryOpen, setSummaryOpen] = useState(false);
  // Labels from page-builder layout "cart".
  const t = usePageTexts("cart");
  const ts = useT("storefront");
  const money = useMoney();

  const checkoutButton = (className = "") => (
    <Link href={blocked ? "#" : "/checkout"} aria-disabled={blocked} className={`${sf.btnPrimary} w-full ${blocked ? "pointer-events-none" : ""} ${className}`}>
      {t("checkout_button", "Checkout")} · {money(cart.subtotal)}
    </Link>
  );

  return (
    <>
      <StoreBreadcrumbs items={[{ label: ts("header.bag", "Bag") }]} contained />
      <main className={`${sf.container} max-w-[1160px] pb-28 lg:pb-14`}>
        <PageTitle center eyebrow={ts("cart.eyebrow", "Your selection")} title={t("title", ts("header.bag", "Bag"))} className="py-8 sm:py-10" />

        {isLoading && !cart.items.length ? (
          <ScentLoader label={ts("cart.loading", "Loading your bag")} />
        ) : !cart.items.length ? (
          <div className="sf-glass mx-auto max-w-2xl rounded-[28px]">
            <EmptyState
              title={t("empty_title", "Your bag is empty.")}
              body={t("empty_body", "") || undefined}
              action={
                <Link href="/shop" className={sf.btnPrimary}>
                  {t("empty_cta", "Discover the collection")}
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
            {/* mobile: collapsible summary on top */}
            <div className="sf-glass-strong rounded-[22px] lg:hidden">
              <button type="button" aria-expanded={summaryOpen} aria-controls="cart-summary-mobile" onClick={() => setSummaryOpen((o) => !o)} className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-start">
                <span className="min-w-0 text-[12px] uppercase tracking-[0.16em] text-[#4A443B]">
                  {t("summary_heading", "Summary")} · {ts("cart.items_count", "{count} items", { count: cart.total_quantity })}
                </span>
                <span className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-[18px]">
                  {money(cart.subtotal)}
                  <ChevronDown size={16} className={`text-[#7A5A28] transition-transform ${summaryOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                </span>
              </button>
              <div id="cart-summary-mobile" hidden={!summaryOpen} className="border-t border-[#EFE5D2] px-5 py-4">
                <Totals subtotal={cart.subtotal} label={t("subtotal", "Subtotal")} note={t("summary_note", "Delivery and coupons are calculated at checkout.")} />
              </div>
            </div>

            <ul className="space-y-3">
              {cart.items.map((line) => (
                <li key={line.variant_id} className={`sf-glass flex gap-4 rounded-[22px] p-3 transition sm:p-4 ${pending === line.variant_id ? "opacity-60" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={line.image_url ?? "/images/perfume-bottle.webp"} alt="" width={80} height={100} className="h-[100px] w-20 shrink-0 rounded-2xl bg-[#FBF8F2] object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href={`/products/${line.product_slug}`} className="font-display text-[18px] leading-snug hover:text-[#7A5A28]">
                        {line.product_name}
                      </Link>
                      <p className="text-[13px] text-[#5E5A52]">
                        {line.variant_name} · {money(line.unit_price)}
                      </p>
                      {!line.purchasable ? <p className="mt-1 text-[12px] text-[#A3271B]">{t("unavailable_item", "No longer available, please remove it")}</p> : null}
                      {line.purchasable && !line.in_stock ? <p className="mt-1 text-[12px] text-[#A3271B]">{ts("cart.only_left", "Only {count} left", { count: line.available })}</p> : null}
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-5">
                      <Stepper
                        value={line.quantity}
                        max={Math.min(MAX_QTY, line.available)}
                        disabled={pending === line.variant_id}
                        labels={{ decrease: t("quantity_decrease", "Decrease quantity"), increase: t("quantity_increase", "Increase quantity") }}
                        onChange={(quantity) => dispatch(updateCartItem({ variantId: line.variant_id, quantity }))}
                      />
                      <span className="text-end text-[15px] font-medium sm:w-28">{money(line.line_total)}</span>
                      <button
                        type="button"
                        onClick={() => dispatch(removeCartItem(line.variant_id))}
                        aria-label={ts("cart.remove_named", "{action} {name}", { action: t("remove", "Remove"), name: line.product_name })}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#7A7266] hover:bg-[#FBE7E5] hover:text-[#A3271B]"
                      >
                        <Trash2 size={16} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="sf-glass-strong hidden h-fit rounded-[26px] p-6 lg:sticky lg:top-[calc(var(--header-h,96px)+16px)] lg:block">
              <p className="sf-dot font-display text-[22px]">{t("summary_heading", "Summary")}</p>
              <div className="mt-5">
                <Totals subtotal={cart.subtotal} label={t("subtotal", "Subtotal")} note={t("summary_note", "Delivery and coupons are calculated at checkout.")} />
              </div>
              {checkoutButton("mt-6")}
              {blocked ? <Notice className="mt-3">{t("adjust_items", "Adjust the items marked above to continue.")}</Notice> : null}
              <p className="mt-4 flex items-center justify-center gap-2 text-[12px] text-[#5E5A52]">
                <ShieldCheck size={14} className="text-[#B08D57]" aria-hidden="true" /> {ts("cart.assurance", "Cash on delivery · 15-day returns")}
              </p>
            </aside>

            {/* mobile: sticky checkout button above the tab bar */}
            <div className="fixed inset-x-0 bottom-[var(--sf-tabbar-h)] z-30 px-3 pb-1.5 lg:hidden">
              <div className="sf-glass-strong mx-auto max-w-[520px] rounded-full bg-[rgba(255,253,248,0.95)] p-1.5">{checkoutButton()}</div>
              {blocked ? <p className="mt-1 text-center text-[12px] text-[#A3271B]">{t("adjust_items", "Adjust the items marked above to continue.")}</p> : null}
            </div>
          </div>
        )}
      </main>
    </>
  );
}

function Totals({ subtotal, label, note }: { subtotal: string; label: string; note: string }) {
  const money = useMoney();
  return (
    <>
      <div className="flex items-baseline justify-between text-[15px]">
        <span>{label}</span>
        <span className="font-display text-[22px]">{money(subtotal)}</span>
      </div>
      <p className="mt-2 text-[12px] text-[#5E5A52]">{note}</p>
    </>
  );
}
