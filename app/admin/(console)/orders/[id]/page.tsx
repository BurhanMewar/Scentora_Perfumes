"use client";

import Select from "@/components/ui/Select";
import { use, useEffect, useState } from "react";
import { adminLocale, useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { Alert, Button, Card, CardHeader, PageHeader, Spinner, StatusBadge, formatDate, formatMoney, useStatusLabel } from "@/components/admin/ui";
import {
  fetchCmsOrderById,
  selectCmsOrderError,
  selectCmsOrderIsUpdating,
  selectCmsOrderUpdateError,
  selectCurrentCmsOrder,
  updateOrderStatus,
  updateOrderTracking,
} from "@/slice/CmsOrderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { OrderStatus } from "@/types/models";

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useAdminT();
  const statusLabel = useStatusLabel();
  const dispatch = useAppDispatch();
  const order = useAppSelector(selectCurrentCmsOrder);
  const error = useAppSelector(selectCmsOrderError);
  const updateError = useAppSelector(selectCmsOrderUpdateError);
  const isUpdating = useAppSelector(selectCmsOrderIsUpdating);
  const can = useCan("ORDERS");
  const [nextStatus, setNextStatus] = useState<OrderStatus | "">("");
  const [note, setNote] = useState("");

  useEffect(() => {
    void dispatch(fetchCmsOrderById(id));
  }, [dispatch, id]);

  if (error && !order) return <Alert>{error}</Alert>;
  if (!order || order.id !== id) return <Spinner />;

  const address = order.shipping_address;

  async function applyStatus() {
    if (!nextStatus) return;
    const result = await dispatch(updateOrderStatus({ id, status: nextStatus, note: note || undefined }));
    if (updateOrderStatus.fulfilled.match(result)) {
      setNextStatus("");
      setNote("");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={t("orders.detail.eyebrow", "Order · placed {date}", { date: formatDate(order.created_at) })}
        title={order.order_number}
        crumb={order.order_number}
        actions={
          <>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} />
          </>
        }
      />
      {updateError ? <div className="mb-4"><Alert>{updateError}</Alert></div> : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title={t("orders.detail.items", "Items")} />
            <ul>
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 border-t border-[#F1EBDF] px-5 py-3 first:border-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.image_url ? <img src={item.image_url} alt="" className="h-14 w-11 rounded object-cover" /> : null}
                  <div className="flex-1">
                    <p className="font-medium">{item.product_name}</p>
                    <p className="text-xs text-[#8F8676]">
                      {item.variant_name} · {item.sku}
                    </p>
                  </div>
                  <p className="text-sm text-[#5E5A52]">
                    {item.quantity} × {formatMoney(item.unit_price)}
                  </p>
                  <p className="w-32 text-end font-medium">{formatMoney(item.total_price)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-[#ECE4D4] px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-[#5E5A52]">{t("orders.detail.subtotal", "Subtotal")}</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-[#5E5A52]">{order.coupon ? t("orders.detail.discount_code", "Discount ({code})", { code: order.coupon.code }) : t("orders.detail.discount", "Discount")}</dt>
                <dd>− {formatMoney(order.discount_amount)}</dd>
              </div>
              <div className="flex justify-between"><dt className="text-[#5E5A52]">{t("orders.detail.shipping", "Shipping")}</dt><dd>{formatMoney(order.shipping_fee)}</dd></div>
              <div className="flex justify-between pt-2 text-base font-semibold"><dt>{t("orders.col.total", "Total")}</dt><dd>{formatMoney(order.total_amount)}</dd></div>
            </dl>
          </Card>

          <Card>
            <CardHeader title={t("orders.detail.history", "History")} />
            <ol className="px-5 py-3">
              {order.history.map((h, i) => (
                <li key={h.id ?? i} className="flex gap-4 py-2">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#B08D57]" aria-hidden="true" />
                  <div className="text-sm">
                    <p>
                      <span className="font-medium">{statusLabel(h.status)}</span>
                      <span className="ms-2 text-[#8F8676]">{new Date(h.created_at).toLocaleString(adminLocale())}</span>
                      {h.changed_by ? <span className="ms-2 text-[#8F8676]">{t("orders.detail.changed_by", "by {name}", { name: h.changed_by })}</span> : null}
                    </p>
                    {h.note ? <p className="text-[#5E5A52]">{h.note}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          {can.update ? (
            <Card>
              <CardHeader title={t("orders.detail.update_status", "Update status")} />
              <div className="space-y-3 p-5">
                {order.allowed_statuses.length ? (
                  <>
                    <Select
                      label={t("orders.detail.move_to", "Move to")}
                      className="text-sm"
                      value={nextStatus}
                      onChange={(v) => setNextStatus(v as OrderStatus | "")}
                      placeholder={t("orders.detail.choose_status", "Choose a status…")}
                      options={order.allowed_statuses.map((s) => ({ value: s, label: statusLabel(s) }))}
                    />
                    <label className="block text-sm">
                      <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{t("orders.detail.note", "Note to customer (optional)")}</span>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full rounded-lg border border-[#D9CFBC] p-3" />
                    </label>
                    <Button onClick={applyStatus} disabled={!nextStatus || isUpdating} className="w-full">
                      {isUpdating ? t("common.saving", "Saving…") : t("orders.detail.update_status", "Update status")}
                    </Button>
                    <p className="text-xs text-[#8F8676]">{t("orders.detail.status_hint", "Cancelling, rejecting or returning puts the items back in stock. Delivering marks the cash as collected.")}</p>
                  </>
                ) : (
                  <p className="text-sm text-[#5E5A52]">{t("orders.detail.final_status", "This order is {status}; no further changes.", { status: statusLabel(order.status) })}</p>
                )}
              </div>
            </Card>
          ) : null}

          <Card>
            <CardHeader title={t("orders.detail.customer_delivery", "Customer & delivery")} />
            <div className="space-y-1 p-5 text-sm">
              <p className="font-medium">{order.customer_name ?? t("orders.guest", "Guest")}</p>
              <p>{order.customer_email}</p>
              <p>{order.customer_phone}</p>
              <p className="pt-3 text-[#4A443B]">
                {[address?.address_line1, address?.address_line2, address?.city, address?.state, address?.postal_code, address?.country].filter(Boolean).join(", ")}
              </p>
            </div>
          </Card>

          <TrackingForm key={`${order.id}-${order.updated_at}`} order={order} canEdit={can.update} isUpdating={isUpdating} onSave={(input) => dispatch(updateOrderTracking({ id, input }))} />
        </div>
      </div>
    </>
  );
}

function TrackingForm({
  order,
  canEdit,
  isUpdating,
  onSave,
}: {
  order: { courier_name: string | null; tracking_number: string | null; tracking_url: string | null };
  canEdit: boolean;
  isUpdating: boolean;
  onSave: (input: Record<string, string>) => void;
}) {
  const t = useAdminT();
  const labels = {
    courier_name: t("orders.tracking.courier_name", "Courier name"),
    tracking_number: t("orders.tracking.tracking_number", "Tracking number"),
    tracking_url: t("orders.tracking.tracking_url", "Tracking URL"),
  };
  const [tracking, setTracking] = useState({
    courier_name: order.courier_name ?? "",
    tracking_number: order.tracking_number ?? "",
    tracking_url: order.tracking_url ?? "",
  });
  return (
          <Card>
            <CardHeader title={t("orders.tracking.title", "Courier tracking")} />
            <div className="space-y-3 p-5">
              {(["courier_name", "tracking_number", "tracking_url"] as const).map((field) => (
                <label key={field} className="block text-sm">
                  <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{labels[field]}</span>
                  <input
                    value={tracking[field]}
                    disabled={!canEdit}
                    onChange={(e) => setTracking((prev) => ({ ...prev, [field]: e.target.value }))}
                    className="h-10 w-full rounded-lg border border-[#D9CFBC] px-3"
                  />
                </label>
              ))}
              {canEdit ? (
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={isUpdating}
                  onClick={() => onSave(Object.fromEntries(Object.entries(tracking).filter(([, v]) => v.trim())))}
                >
                  {t("orders.tracking.save", "Save tracking")}
                </Button>
              ) : null}
            </div>
          </Card>
  );
}
