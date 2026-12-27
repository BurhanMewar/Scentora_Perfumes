"use client";

import Link from "next/link";
import ListPage from "@/components/admin/ListPage";
import { useListPage } from "@/components/admin/useListPage";
import { ActiveBadge, formatDate, formatMoney, type Column } from "@/components/admin/ui";
import { fetchCustomers, fetchMoreCustomers, selectCustomerError, selectCustomerMeta, selectCustomers, selectCustomersIsLoading } from "@/slice/CustomerSlice";
import { useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { Customer } from "@/types/models";

export default function CustomersPage() {
  const rows = useAppSelector(selectCustomers);
  const meta = useAppSelector(selectCustomerMeta);
  const isLoading = useAppSelector(selectCustomersIsLoading);
  const error = useAppSelector(selectCustomerError);
  const { search, setSearch, scroll } = useListPage<ListQuery & { search?: string }>((q) => fetchCustomers(q), { more: fetchMoreCustomers, meta });

  const columns: Column<Customer>[] = [
    { key: "n", header: "Customer", render: (c) => <div><Link href={`/admin/customers/${c.id}`} className="font-medium hover:text-[#8A6A35] hover:underline">{c.name ?? "—"}</Link><p className="text-xs text-[#8F8676]">{c.email}</p></div> },
    { key: "o", header: "Orders", render: (c) => c.order_count },
    { key: "s", header: "Spent", render: (c) => formatMoney(c.total_spent) },
    { key: "l", header: "Last order", render: (c) => formatDate(c.last_order_at) },
    { key: "j", header: "Joined", render: (c) => formatDate(c.created_at) },
    { key: "a", header: "Status", render: (c) => <ActiveBadge active={c.is_active} /> },
    { key: "x", header: "", className: "text-right", render: (c) => <Link href={`/admin/customers/${c.id}`} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-medium text-[#8A6A35] hover:bg-[#F6EEDD]">View</Link> },
  ];

  return <ListPage eyebrow="Sales" title="Customers" description="Shoppers with storefront accounts and what they've spent." rows={rows} columns={columns} meta={meta} isLoading={isLoading} error={error} search={search} onSearch={setSearch} scroll={scroll} empty="No customers yet" />;
}
