"use client";

import Select from "@/components/ui/Select";
import { use, useEffect, useState } from "react";
import { useCan } from "@/components/admin/useCan";
import { Alert, Button, Card, CardHeader, PageHeader, Spinner, StatusBadge, formatDate, formatMoney, humanize } from "@/components/admin/ui";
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
        eyebrow={`Order · placed ${formatDate(order.created_at)}`}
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
            <CardHeader title="Items" />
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
                  <p className="w-32 text-right font-medium">{formatMoney(item.total_price)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-[#ECE4D4] px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-[#5E5A52]">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-[#5E5A52]">Discount {order.coupon ? `(${order.coupon.code})` : ""}</dt>
                <dd>− {formatMoney(order.discount_amount)}</dd>
              </div>
              <div className="flex justify-between"><dt className="text-[#5E5A52]">Shipping</dt><dd>{formatMoney(order.shipping_fee)}</dd></div>
              <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(order.total_amount)}</dd></div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="History" />
            <ol className="px-5 py-3">
              {order.history.map((h, i) => (
                <li key={h.id ?? i} className="flex gap-4 py-2">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#B08D57]" aria-hidden="true" />
                  <div className="text-sm">
                    <p>
                      <span className="font-medium">{humanize(h.status)}</span>
                      <span className="ml-2 text-[#8F8676]">{new Date(h.created_at).toLocaleString("en-GB")}</span>
                      {h.changed_by ? <span className="ml-2 text-[#8F8676]">by {h.changed_by}</span> : null}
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
              <CardHeader title="Update status" />
              <div className="space-y-3 p-5">
                {order.allowed_statuses.length ? (
                  <>
                    <Select
                      label="Move to"
                      className="text-sm"
                      value={nextStatus}
                      onChange={(v) => setNextStatus(v as OrderStatus | "")}
                      placeholder="Choose a status…"
                      options={order.allowed_statuses.map((s) => ({ value: s, label: humanize(s) }))}
                    />
                    <label className="block text-sm">
                      <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Note to customer (optional)</span>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full rounded-lg border border-[#D9CFBC] p-3" />
                    </label>
                    <Button onClick={applyStatus} disabled={!nextStatus || isUpdating} className="w-full">
                      {isUpdating ? "Saving…" : "Update status"}
                    </Button>
                    <p className="text-xs text-[#8F8676]">Cancelling, rejecting or returning puts the items back in stock. Delivering marks the cash as collected.</p>
                  </>
                ) : (
                  <p className="text-sm text-[#5E5A52]">This order is {humanize(order.status).toLowerCase()}; no further changes.</p>
                )}
              </div>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Customer & delivery" />
            <div className="space-y-1 p-5 text-sm">
              <p className="font-medium">{order.customer_name ?? "Guest"}</p>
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
  const [tracking, setTracking] = useState({
    courier_name: order.courier_name ?? "",
    tracking_number: order.tracking_number ?? "",
    tracking_url: order.tracking_url ?? "",
  });
  return (
          <Card>
            <CardHeader title="Courier tracking" />
            <div className="space-y-3 p-5">
              {(["courier_name", "tracking_number", "tracking_url"] as const).map((field) => (
                <label key={field} className="block text-sm">
                  <span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">{humanize(field)}</span>
                  <input
                    value={tracking[field]}
                    disabled={!canEdit}
                    onChange={(e) => setTracking((t) => ({ ...t, [field]: e.target.value }))}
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
                  Save tracking
                </Button>
              ) : null}
            </div>
          </Card>
  );
}
