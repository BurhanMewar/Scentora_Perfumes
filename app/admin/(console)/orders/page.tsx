"use client";

import Select from "@/components/ui/Select";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAdminT } from "@/components/admin/i18n";
import { useListPage } from "@/components/admin/useListPage";
import { Alert, ListScreen, TableCard, DataTable, PageHeader, SearchInput, StatusBadge, formatDate, formatMoney, useStatusLabel, type Column } from "@/components/admin/ui";
import { fetchCmsOrders, fetchMoreCmsOrders, selectCmsOrderError, selectCmsOrderMeta, selectCmsOrders, selectCmsOrdersIsLoading } from "@/slice/CmsOrderSlice";
import { useAppSelector } from "@/store/hooks";
import type { CmsOrderQuery, OrderStatus, OrderSummary } from "@/types/models";

const STATUSES: OrderStatus[] = [
  "PENDING", "ACCEPTED", "PROCESSING", "DISPATCHED", "SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY",
  "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED", "CANCELLED", "REJECTED",
];

function OrdersList() {
  const t = useAdminT();
  const statusLabel = useStatusLabel();
  const params = useSearchParams();
  const [status, setStatus] = useState<OrderStatus | "">((params.get("status") as OrderStatus) ?? "");
  const rows = useAppSelector(selectCmsOrders);
  const meta = useAppSelector(selectCmsOrderMeta);
  const isLoading = useAppSelector(selectCmsOrdersIsLoading);
  const error = useAppSelector(selectCmsOrderError);
  const { search, setSearch, scroll } = useListPage<CmsOrderQuery>((q) => fetchCmsOrders(q), {
    filters: status ? { status } : {},
    more: fetchMoreCmsOrders,
    meta,
  });

  const columns: Column<OrderSummary>[] = [
    {
      key: "order",
      header: t("orders.col.order", "Order"),
      render: (o) => (
        <Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-[#8A6A35]">
          {o.order_number}
        </Link>
      ),
    },
    { key: "date", header: t("orders.col.placed", "Placed"), render: (o) => formatDate(o.created_at) },
    {
      key: "customer",
      header: t("orders.col.customer", "Customer"),
      render: (o) => (
        <div>
          <p>{o.customer_name ?? t("orders.guest", "Guest")}</p>
          <p className="text-xs text-[#8F8676]">{o.customer_email}</p>
        </div>
      ),
    },
    { key: "items", header: t("orders.col.items", "Items"), render: (o) => o.item_count ?? "—" },
    { key: "total", header: t("orders.col.total", "Total"), render: (o) => <span className="font-medium">{formatMoney(o.total_amount)}</span> },
    { key: "payment", header: t("orders.col.payment", "Payment"), render: (o) => <StatusBadge status={o.payment_status} /> },
    { key: "status", header: t("common.status", "Status"), render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <ListScreen>
      <PageHeader eyebrow={t("nav.task.sales", "Sales")} title={t("orders.title", "Orders")} description={t("orders.description", "Cash-on-delivery orders from the storefront. Open one to move it along.")} />
      {error ? <div className="mb-4 shrink-0"><Alert>{error}</Alert></div> : null}
      <TableCard>
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[#ECE4D4] px-5 py-4">
          <SearchInput value={search} onChange={setSearch} placeholder={t("orders.search_placeholder", "Order no., name, email, phone…")} />
          <Select
            aria-label={t("common.status", "Status")}
            className="w-52"
            value={status}
            onChange={(v) => setStatus(v as OrderStatus | "")}
            placeholder={t("orders.all_statuses", "All statuses")}
            clearable
            options={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
          />
        </div>
        <DataTable rows={rows} columns={columns} isLoading={isLoading} empty={t("orders.empty", "No orders yet")} scroll={scroll} />
      </TableCard>
    </ListScreen>
  );
}

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersList />
    </Suspense>
  );
}
