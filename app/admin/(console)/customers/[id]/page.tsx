"use client";

import Link from "next/link";
import { type ReactNode, use, useEffect } from "react";
import { ActiveBadge, Alert, Badge, Button, Card, CardHeader, PageHeader, Spinner, StatusBadge, formatDate, formatMoney } from "@/components/admin/ui";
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
  const dispatch = useAppDispatch();
  const customer = useAppSelector(selectCurrentCustomer);
  const error = useAppSelector(selectCustomerError);

  useEffect(() => {
    void dispatch(fetchCustomerById(id));
  }, [dispatch, id]);

  if (error && customer?.id !== id) return <Alert>{error}</Alert>;
  if (!customer || customer.id !== id) return <Spinner label="Loading customer" />;

  const name = customer.name || customer.email;

  return (
    <>
      <PageHeader
        eyebrow={`Customer since ${formatDate(customer.created_at)}`}
        title={name}
        crumb={name}
        description={customer.email}
        actions={
          <>
            <ActiveBadge active={customer.is_active} />
            {customer.email_verified_at ? <Badge tone="green">Email verified</Badge> : <Badge tone="amber">Email not verified</Badge>}
            <Button variant="ghost" href="/admin/customers">← All customers</Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Orders" value={customer.order_count} />
        <Stat label="Total spent" value={formatMoney(customer.total_spent)} />
        <Stat label="Last order" value={formatDate(customer.last_order_at)} />
        <Stat label="Wishlist items" value={customer.wishlist_count} />
        <Stat label="In cart" value={customer.cart_quantity} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent orders" action={customer.order_count ? <Link href="/admin/orders" className="text-xs text-[#8A6A35] hover:underline">All orders</Link> : null} />
          {customer.recent_orders.length ? (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-[0.14em] text-[#5E5A52]">
                    {["Order", "Placed", "Status", "Payment", "Total"].map((h) => (
                      <th key={h} scope="col" className={`sticky top-0 z-10 bg-[#FBF8F2] px-5 py-3 font-medium ${h === "Total" ? "text-right" : ""}`}>{h}</th>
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
                      <td className="px-5 py-3 text-right font-medium">{formatMoney(o.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-8 text-sm text-[#8F8676]">No orders yet.</p>
          )}
        </Card>

        <Card>
          <CardHeader title={`Addresses (${customer.addresses.length})`} />
          {customer.addresses.length ? (
            <ul>
              {customer.addresses.map((a) => (
                <li key={a.id} className="border-t border-[#F1EBDF] px-5 py-4 text-sm first:border-0">
                  <p className="flex items-center gap-2 font-medium">
                    {a.full_name}
                    {a.is_default ? <Badge tone="gold">Default</Badge> : null}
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
            <p className="px-5 py-8 text-sm text-[#8F8676]">No saved addresses.</p>
          )}
          <dl className="grid grid-cols-2 gap-2 border-t border-[#ECE4D4] px-5 py-4 text-xs text-[#5E5A52]">
            <dt>Last sign in</dt>
            <dd className="text-right text-[#0B0B0B]">{formatDate(customer.last_login_at)}</dd>
            <dt>Joined</dt>
            <dd className="text-right text-[#0B0B0B]">{formatDate(customer.created_at)}</dd>
          </dl>
        </Card>
      </div>
    </>
  );
}
