"use client";

import type { OrderDetail } from "@/types/models";
import { useCallback } from "react";
import { useT } from "@/i18n/I18nProvider";
import { useDate, useMoney, useNumber } from "./useMoney";
import { Pill, type Tone } from "./ui";

const STEPS = ["PENDING", "ACCEPTED", "PROCESSING", "DISPATCHED", "OUT_FOR_DELIVERY", "DELIVERED"] as const;
const LABELS: Record<string, string> = {
  PENDING: "Placed",
  ACCEPTED: "Confirmed",
  PROCESSING: "Preparing",
  DISPATCHED: "Dispatched",
  SHIPPED: "Shipped",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REJECTED: "Declined",
  RETURN_REQUESTED: "Return requested",
  RETURNED: "Returned",
  REFUNDED: "Refunded",
};
/** English label (no translation); components use useOrderStatusLabel(). */
export const orderStatusLabel = (status: string) => LABELS[status] ?? status;

/** Translated order status: `order.status.<code lowercase>`, the English label (or the raw code) as fallback. */
export function useOrderStatusLabel() {
  const t = useT("storefront");
  return useCallback(
    (status: string) => {
      switch (status) {
        case "PENDING": return t("order.status.pending", "Placed");
        case "ACCEPTED": return t("order.status.accepted", "Confirmed");
        case "PROCESSING": return t("order.status.processing", "Preparing");
        case "DISPATCHED": return t("order.status.dispatched", "Dispatched");
        case "SHIPPED": return t("order.status.shipped", "Shipped");
        case "IN_TRANSIT": return t("order.status.in_transit", "In transit");
        case "OUT_FOR_DELIVERY": return t("order.status.out_for_delivery", "Out for delivery");
        case "DELIVERED": return t("order.status.delivered", "Delivered");
        case "CANCELLED": return t("order.status.cancelled", "Cancelled");
        case "REJECTED": return t("order.status.rejected", "Declined");
        case "RETURN_REQUESTED": return t("order.status.return_requested", "Return requested");
        case "RETURNED": return t("order.status.returned", "Returned");
        case "REFUNDED": return t("order.status.refunded", "Refunded");
        default: return LABELS[status] ?? status;
      }
    },
    [t],
  );
}

const ORDER_TONES: Record<string, Tone> = {
  PENDING: "amber",
  ACCEPTED: "blue",
  PROCESSING: "blue",
  DISPATCHED: "gold",
  SHIPPED: "gold",
  IN_TRANSIT: "gold",
  OUT_FOR_DELIVERY: "gold",
  DELIVERED: "green",
  CANCELLED: "red",
  REJECTED: "red",
  RETURN_REQUESTED: "amber",
  RETURNED: "neutral",
  REFUNDED: "neutral",
};
export const orderTone = (status: string): Tone => ORDER_TONES[status] ?? "neutral";

/** Order summary + progress stepper + items, shared by My orders and guest tracking. */
export default function OrderView({ order, actions }: { order: OrderDetail; actions?: React.ReactNode }) {
  const reached = new Set(order.history.map((h) => (h.status === "SHIPPED" || h.status === "IN_TRANSIT" ? "DISPATCHED" : h.status)));
  const stopped = ["CANCELLED", "REJECTED"].includes(order.status);
  const t = useT("storefront");
  const money = useMoney();
  const num = useNumber();
  const date = useDate();
  const statusLabel = useOrderStatusLabel();

  return (
    <div className="space-y-4">
      <div className="sf-glass flex flex-wrap items-end justify-between gap-4 rounded-[28px] p-5 sm:p-7">
        <div className="min-w-0">
          <p className="eyebrow">
            {t("order.order", "Order")} <span dir="ltr">{order.order_number}</span>
          </p>
          <h1 className="sf-dot mt-2 font-display text-[30px] font-normal sm:text-[34px]">{statusLabel(order.status)}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[#5E5A52]">
            <Pill tone={orderTone(order.status)}>{statusLabel(order.status)}</Pill>
            {t("order.placed_on", "Placed {date}", { date: date(order.created_at, { day: "numeric", month: "long", year: "numeric" }) })}
          </p>
        </div>
        {actions}
      </div>

      {!stopped ? (
        <div className="sf-glass rounded-[28px] p-5 sm:p-7">
          <ol className="grid grid-cols-3 gap-y-6 sm:grid-cols-6">
            {STEPS.map((step, i) => {
              const done = reached.has(step) || (step === "DISPATCHED" && reached.has("OUT_FOR_DELIVERY"));
              return (
                <li key={step} className="relative text-center">
                  {i ? <span className={`absolute end-1/2 top-[13px] -z-0 h-0.5 w-full rounded-full ${done ? "bg-[#B08D57]" : "bg-[#EFE5D2]"}`} aria-hidden="true" /> : null}
                  <span
                    className={`relative mx-auto grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] ${done ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-[#E2D6BF] bg-white text-[#7A7266]"}`}
                    aria-hidden="true"
                  >
                    {done ? "✓" : num(i + 1)}
                  </span>
                  <span className={`mt-2 block text-[11px] uppercase tracking-[0.12em] ${done ? "text-[#0B0B0B]" : "text-[#7A7266]"}`}>
                    {statusLabel(step)}
                    <span className="sr-only">{done ? ` ${t("order.step_done", "(done)")}` : ""}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          {order.tracking_number ? (
            <p className="mt-6 text-center text-[13px] text-[#5E5A52]">
              {order.courier_name ?? t("order.courier", "Courier")} ·{" "}
              {order.tracking_url ? (
                <a href={order.tracking_url} dir="ltr" className="text-[#7A5A28] underline" target="_blank" rel="noreferrer">
                  {order.tracking_number}
                </a>
              ) : (
                <span dir="ltr">{order.tracking_number}</span>
              )}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <ul className="space-y-2.5">
          {order.items.map((item) => (
            <li key={item.id} className="sf-glass flex items-center gap-4 rounded-[22px] p-3 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image_url ?? "/images/perfume-bottle.webp"} alt="" width={64} height={80} className="h-20 w-16 shrink-0 rounded-xl bg-[#FBF8F2] object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[17px] leading-snug">{item.product_name}</p>
                <p className="text-[13px] text-[#5E5A52]">
                  {item.variant_name} · {t("order.qty_times_price", "{quantity} × {price}", { quantity: num(item.quantity), price: money(item.unit_price) })}
                </p>
              </div>
              <p className="shrink-0 text-[14px]">{money(item.total_price)}</p>
            </li>
          ))}
        </ul>
        <aside className="sf-glass-strong h-fit rounded-[26px] p-6 text-[14px]">
          <dl className="space-y-2">
            <div className="flex justify-between"><dt>{t("cart.subtotal", "Subtotal")}</dt><dd>{money(order.subtotal)}</dd></div>
            {Number(order.discount_amount) > 0 ? (
              <div className="flex justify-between text-[#1F6B3A]"><dt>
                  {t("order.discount", "Discount")} {order.coupon_code ? <span dir="ltr">({order.coupon_code})</span> : null}
                </dt><dd>− {money(order.discount_amount)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt>{t("order.delivery", "Delivery")}</dt><dd>{Number(order.shipping_fee) ? money(order.shipping_fee) : t("order.delivery_free", "Complimentary")}</dd></div>
            <div className="flex items-baseline justify-between border-t border-[#EFE5D2] pt-3 text-[16px]"><dt>{t("order.total", "Total")}</dt><dd className="font-display text-[22px]">{money(order.total_amount)}</dd></div>
          </dl>
          <p className="mt-4">
            <Pill tone={order.payment_status === "PAID" ? "green" : "amber"}>{order.payment_status === "PAID" ? t("order.cod_paid", "Cash on delivery · paid") : t("order.cod_due", "Cash on delivery · to be paid on arrival")}</Pill>
          </p>
          <p className="sf-label mt-5">{t("order.delivering_to", "Delivering to")}</p>
          <p className="mt-1.5 text-[13px] leading-relaxed">
            {[order.shipping_address?.full_name, order.shipping_address?.address_line1, order.shipping_address?.address_line2, order.shipping_address?.city, order.shipping_address?.country].filter(Boolean).join(", ")}
          </p>
        </aside>
      </div>
    </div>
  );
}
