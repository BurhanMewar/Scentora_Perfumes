"use client";

import Link from "next/link";
import { type ReactNode, use, useEffect } from "react";
import { ActiveBadge, Alert, Badge, Button, Card, CardHeader, PageHeader, Spinner, StatusBadge, formatDate, formatMoney } from "@/components/admin/ui";
import { useAdminT } from "@/components/admin/i18n";
import { fetchCustomerById, selectCurrentCustomer, selectCustomerError } from "@/slice/CustomerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#ECE4D4] bg-white px-5 py-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#5E5A52]">{label}</p>
      <p className="mt-2 font-[family-name:var(--font-cms-display)] text-2xl text-[#0B0B0B]">{value}</p>
    </div>
  );
}

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const customer = useAppSelector(selectCurrentCustomer);
  const error = useAppSelector(selectCustomerError);

  useEffect(() => {
    void dispatch(fetchCustomerById(id));
  }, [dispatch, id]);

  if (error && customer?.id !== id) return <Alert>{error}</Alert>;
  if (!customer || customer.id !== id) return <Spinner label={t("customers.detail.loading", "Loading customer")} />;

  const name = customer.name || customer.email;

  return (
    <>
      <PageHeader
        eyebrow={t("customers.detail.since", "Customer since {date}", { date: formatDate(customer.created_at) })}
        title={name}
        crumb={name}
        description={customer.email}
        actions={
          <>
            <ActiveBadge active={customer.is_active} />
            {customer.email_verified_at ? <Badge tone="green">{t("customers.detail.email_verified", "Email verified")}</Badge> : <Badge tone="amber">{t("customers.detail.email_not_verified", "Email not verified")}</Badge>}
            <Button variant="ghost" href="/admin/customers"><span aria-hidden="true" className="inline-block rtl:-scale-x-100">←</span> {t("customers.detail.all", "All customers")}</Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label={t("customers.col.orders", "Orders")} value={customer.order_count} />
        <Stat label={t("customers.detail.total_spent", "Total spent")} value={formatMoney(customer.total_spent)} />
        <Stat label={t("customers.col.last_order", "Last order")} value={formatDate(customer.last_order_at)} />
        <Stat label={t("customers.detail.wishlist_items", "Wishlist items")} value={customer.wishlist_count} />
        <Stat label={t("customers.detail.in_cart", "In cart")} value={customer.cart_quantity} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={t("customers.detail.recent_orders", "Recent orders")} action={customer.order_count ? <Link href="/admin/orders" className="text-xs text-[#8A6A35] hover:underline">{t("customers.detail.all_orders", "All orders")}</Link> : null} />
          {customer.recent_orders.length ? (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-start text-[11px] uppercase tracking-[0.14em] text-[#5E5A52]">
                    {[
                      { key: "order", label: t("orders.col.order", "Order") },
                      { key: "placed", label: t("orders.col.placed", "Placed") },
                      { key: "status", label: t("common.status", "Status") },
                      { key: "payment", label: t("orders.col.payment", "Payment") },
                      { key: "total", label: t("orders.col.total", "Total") },
                    ].map((h) => (
                      <th key={h.key} scope="col" className={`sticky top-0 z-10 bg-[#FBF8F2] px-5 py-3 font-medium ${h.key === "total" ? "text-end" : ""}`}>{h.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {customer.recent_orders.map((o) => (
                    <tr key={o.id} className="border-t border-[#F1EBDF] hover:bg-[#FDFBF7]">
                      <td className="px-5 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-[#8A6A35] hover:underline">{o.order_number}</Link></td>
                      <td className="px-5 py-3 text-[#4A443B]">{formatDate(o.created_at)}</td>
                      <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                      <td className="px-5 py-3"><StatusBadge status={o.payment_status} /></td>
                      <td className="px-5 py-3 text-end font-medium">{formatMoney(o.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-8 text-sm text-[#8F8676]">{t("customers.detail.no_orders", "No orders yet.")}</p>
          )}
        </Card>

        <Card>
          <CardHeader title={t("customers.detail.addresses", "Addresses ({count})", { count: customer.addresses.length })} />
          {customer.addresses.length ? (
            <ul>
              {customer.addresses.map((a) => (
                <li key={a.id} className="border-t border-[#F1EBDF] px-5 py-4 text-sm first:border-0">
                  <p className="flex items-center gap-2 font-medium">
                    {a.full_name}
                    {a.is_default ? <Badge tone="gold">{t("customers.detail.default", "Default")}</Badge> : null}
                  </p>
                  <p className="mt-1 text-[#4A443B]">
                    {a.address_line1}
                    {a.address_line2 ? `, ${a.address_line2}` : ""}
                  </p>
                  <p className="text-[#4A443B]">{[a.city, a.state, a.postal_code, a.country].filter(Boolean).join(", ")}</p>
                  <p className="mt-1 text-xs text-[#8F8676]">{a.phone}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-[#8F8676]">{t("customers.detail.no_addresses", "No saved addresses.")}</p>
          )}
          <dl className="grid grid-cols-2 gap-2 border-t border-[#ECE4D4] px-5 py-4 text-xs text-[#5E5A52]">
            <dt>{t("customers.detail.last_sign_in", "Last sign in")}</dt>
            <dd className="text-end text-[#0B0B0B]">{formatDate(customer.last_login_at)}</dd>
            <dt>{t("customers.col.joined", "Joined")}</dt>
            <dd className="text-end text-[#0B0B0B]">{formatDate(customer.created_at)}</dd>
          </dl>
        </Card>
      </div>
    </>
  );
}
