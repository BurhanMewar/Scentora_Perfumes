"use client";

import Link from "next/link";
import Select from "@/components/ui/Select";
import ListPage from "@/components/admin/ListPage";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { StatusBadge, formatDate, useStatusLabel, type Column } from "@/components/admin/ui";
import { fetchInquiries, fetchMoreInquiries, selectInquiries, selectInquiriesIsLoading, selectInquiryError, selectInquiryMeta, updateInquiry } from "@/slice/InquirySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { ContactInquiry, InquiryStatus } from "@/types/models";

const STATUSES: InquiryStatus[] = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"];

export default function InquiriesPage() {
  const t = useAdminT();
  const statusLabel = useStatusLabel();
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectInquiries);
  const meta = useAppSelector(selectInquiryMeta);
  const isLoading = useAppSelector(selectInquiriesIsLoading);
  const error = useAppSelector(selectInquiryError);
  const can = useCan("CONTACT_INQUIRIES");
  const { search, setSearch, scroll } = useListPage<ListQuery & { search?: string }>((q) => fetchInquiries(q), { more: fetchMoreInquiries, meta });

  const columns: Column<ContactInquiry>[] = [
    { key: "f", header: t("inquiries.col.from", "From"), render: (i) => <div><p className="font-medium">{i.name}</p><p className="text-xs text-[#8F8676]">{i.email}{i.phone ? ` · ${i.phone}` : ""}</p></div> },
    { key: "m", header: t("inquiries.col.message", "Message"), className: "max-w-lg", render: (i) => <div><Link href={`/admin/contact-inquiries/${i.id}`} className="font-medium hover:text-[#8A6A35] hover:underline">{i.subject}</Link><p className="line-clamp-2 text-[#4A443B]">{i.message}</p></div> },
    { key: "d", header: t("inquiries.col.received", "Received"), render: (i) => formatDate(i.created_at) },
    {
      key: "s",
      header: t("common.status", "Status"),
      render: (i) =>
        can.update ? (
          <Select
            size="sm"
            className="w-36"
            aria-label={t("inquiries.status_for", "Status for {subject}", { subject: i.subject })}
            value={i.status}
            onChange={(v) => v && dispatch(updateInquiry({ id: i.id, input: { status: v as InquiryStatus } }))}
            options={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
          />
        ) : (
          <StatusBadge status={i.status} />
        ),
    },
    { key: "x", header: "", className: "text-end", render: (i) => <Link href={`/admin/contact-inquiries/${i.id}`} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-medium text-[#8A6A35] hover:bg-[#F6EEDD]">{t("inquiries.open", "Open")}</Link> },
  ];

  return <ListPage eyebrow={t("nav.task.engagement", "Engagement")} title={t("inquiries.title", "Contact inquiries")} description={t("inquiries.description", "Messages sent through the storefront contact form.")} rows={rows} columns={columns} meta={meta} isLoading={isLoading} error={error} search={search} onSearch={setSearch} scroll={scroll} empty={t("inquiries.empty", "No messages yet")} />;
}
