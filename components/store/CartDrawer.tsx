"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import {
  closeCart,
  removeCartItem,
  selectCart,
  selectCartError,
  selectCartIsOpen,
  selectCartPendingVariantId,
  updateCartItem,
} from "@/slice/CartSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import { useT } from "@/i18n/I18nProvider";
import { useMoney, useNumber } from "./useMoney";
import { EmptyState, Notice, sf, undot } from "./ui";
import { useOverlay } from "./useOverlay";

const MAX_QTY = 10;

export default function CartDrawer() {
  const open = useAppSelector(selectCartIsOpen);
  if (!open) return null;
  return <Drawer />;
}

/** The bag as a glass drawer from the end edge (right in LTR, left in RTL; full width on phones). */
function Drawer() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector(selectCart);
  const pending = useAppSelector(selectCartPendingVariantId);
  const error = useAppSelector(selectCartError);
  const t = usePageTexts("global");
  const ts = useT("storefront");
  const money = useMoney();
  const num = useNumber();
  const panel = useRef<HTMLElement | null>(null);
  const close = () => dispatch(closeCart());
  useOverlay(panel, close);

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" tabIndex={-1} aria-label={ts("cart.close_bag", "Close bag")} className="sf-anim-fade absolute inset-0 bg-[#2A2620]/35 backdrop-blur-[2px]" onClick={close} />
      <aside
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={t("cart_drawer_title", "Your bag")}
        className="sf-glass-strong sf-anim-end absolute inset-y-0 end-0 flex w-full max-w-[440px] flex-col bg-[rgba(255,253,248,0.95)] sm:inset-y-3 sm:end-3 sm:rounded-[28px]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EFE5D2] px-5 pb-4 pt-[max(16px,env(safe-area-inset-top))] sm:px-6">
          <p className="flex items-center gap-3 font-display text-[22px]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#F6EEDD] text-[#7A5A28]" aria-hidden="true">
              <ShoppingBag size={17} strokeWidth={1.5} />
            </span>
            <span className="sf-dot">{undot(t("cart_drawer_title", "Your bag"))}</span>
            {cart.total_quantity ? <span className="rounded-full bg-[#F6EEDD] px-2.5 py-0.5 font-sans text-[12px] text-[#7A5A28]">{num(cart.total_quantity)}</span> : null}
          </p>
          <button type="button" data-autofocus aria-label={ts("cart.close_bag", "Close bag")} onClick={close} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white">
            <X size={19} strokeWidth={1.4} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5">
          {error ? <Notice className="mt-4">{error}</Notice> : null}
          {cart.items.length ? (
            <ul className="space-y-3 py-4">
              {cart.items.map((line) => (
                <li key={line.variant_id} className={`flex gap-4 rounded-2xl border border-[#EFE5D2] bg-white/70 p-3 transition ${pending === line.variant_id ? "opacity-60" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={line.image_url ?? "/images/perfume-bottle.webp"} alt="" className="h-28 w-[84px] shrink-0 rounded-xl bg-[#FBF8F2] object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/products/${line.product_slug}`} onClick={close} className="font-display text-[17px] leading-snug hover:text-[#7A5A28]">
                        {line.product_name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => dispatch(removeCartItem(line.variant_id))}
                        aria-label={ts("cart.remove_item", "Remove {name}", { name: line.product_name })}
                        className="-me-1 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#7A7266] hover:bg-[#FBE7E5] hover:text-[#A3271B]"
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>
                    </div>
                    <p className="text-[13px] text-[#5E5A52]">{line.variant_name}</p>
                    {!line.purchasable ? <p className="mt-1 text-[12px] text-[#A3271B]">{ts("cart.no_longer_available", "No longer available")}</p> : null}
                    {line.purchasable && !line.in_stock ? <p className="mt-1 text-[12px] text-[#A3271B]">{ts("cart.only_left", "Only {count} left", { count: line.available })}</p> : null}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <Stepper
                        value={line.quantity}
                        disabled={pending === line.variant_id}
                        max={Math.min(MAX_QTY, line.available)}
                        onChange={(quantity) => dispatch(updateCartItem({ variantId: line.variant_id, quantity }))}
                      />
                      <span className="text-[14px] font-medium">{money(line.line_total)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={t("cart_drawer_empty", ts("cart.empty_title", "Your bag is empty"))}
              body={ts("cart.empty_body", "Find a scent that feels like you.")}
              action={
                <Link href="/shop" onClick={close} className={sf.btnPrimary}>
                  {ts("cart.discover", "Discover the collection")}
                </Link>
              }
            />
          )}
        </div>

        {cart.items.length ? (
          <div className="border-t border-[#EFE5D2] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 sm:px-6">
            <div className="flex items-baseline justify-between text-[15px]">
              <span>{ts("cart.subtotal", "Subtotal")}</span>
              <span className="font-display text-[22px]">{money(cart.subtotal)}</span>
            </div>
            <p className="mt-1 text-[12px] text-[#5E5A52]">{ts("cart.drawer_note", "Delivery and any coupon are applied at checkout. Pay cash on delivery.")}</p>
            <Link href="/checkout" onClick={close} className={`${sf.btnPrimary} mt-5 w-full`}>
              {t("cart_drawer_checkout", ts("cart.checkout", "Checkout"))}
            </Link>
            <Link href="/cart" onClick={close} className={`${sf.btnSecondary} mt-2 w-full`}>
              {t("cart_drawer_view", ts("cart.view_bag", "View bag"))}
            </Link>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

/** Rounded − n + quantity control (44px targets). */
export function Stepper({
  value,
  onChange,
  max,
  disabled = false,
  labels,
}: {
  value: number;
  onChange: (value: number) => void;
  max: number;
  disabled?: boolean;
  labels?: { decrease: string; increase: string };
}) {
  const t = useT("storefront");
  const num = useNumber();
  const decrease = labels?.decrease ?? t("cart.decrease_quantity", "Decrease quantity");
  const increase = labels?.increase ?? t("cart.increase_quantity", "Increase quantity");
  return (
    <div className="flex h-11 items-center rounded-full border border-[#E2D6BF] bg-white/85">
      <button type="button" aria-label={decrease} disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className="grid h-11 w-11 place-items-center rounded-full disabled:opacity-30">
        <Minus size={14} />
      </button>
      <span className="w-6 text-center text-[14px]" aria-live="polite">
        {num(value)}
      </span>
      <button type="button" aria-label={increase} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className="grid h-11 w-11 place-items-center rounded-full disabled:opacity-30">
        <Plus size={14} />
      </button>
    </div>
  );
}
