"use client";

import Link from "next/link";
import Select from "@/components/ui/Select";
import ListPage from "@/components/admin/ListPage";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { StatusBadge, formatDate, humanize, type Column } from "@/components/admin/ui";
import { fetchInquiries, fetchMoreInquiries, selectInquiries, selectInquiriesIsLoading, selectInquiryError, selectInquiryMeta, updateInquiry } from "@/slice/InquirySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { ContactInquiry, InquiryStatus } from "@/types/models";

const STATUSES: InquiryStatus[] = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"];

export default function InquiriesPage() {
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectInquiries);
  const meta = useAppSelector(selectInquiryMeta);
  const isLoading = useAppSelector(selectInquiriesIsLoading);
  const error = useAppSelector(selectInquiryError);
  const can = useCan("CONTACT_INQUIRIES");
  const { search, setSearch, scroll } = useListPage<ListQuery & { search?: string }>((q) => fetchInquiries(q), { more: fetchMoreInquiries, meta });

  const columns: Column<ContactInquiry>[] = [
    { key: "f", header: "From", render: (i) => <div><p className="font-medium">{i.name}</p><p className="text-xs text-[#8F8676]">{i.email}{i.phone ? ` · ${i.phone}` : ""}</p></div> },
    { key: "m", header: "Message", className: "max-w-lg", render: (i) => <div><Link href={`/admin/contact-inquiries/${i.id}`} className="font-medium hover:text-[#8A6A35] hover:underline">{i.subject}</Link><p className="line-clamp-2 text-[#4A443B]">{i.message}</p></div> },
    { key: "d", header: "Received", render: (i) => formatDate(i.created_at) },
    {
      key: "s",
      header: "Status",
      render: (i) =>
        can.update ? (
          <Select
            size="sm"
            className="w-36"
            aria-label={`Status for ${i.subject}`}
            value={i.status}
            onChange={(v) => v && dispatch(updateInquiry({ id: i.id, input: { status: v as InquiryStatus } }))}
            options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
          />
        ) : (
          <StatusBadge status={i.status} />
        ),
    },
    { key: "x", header: "", className: "text-right", render: (i) => <Link href={`/admin/contact-inquiries/${i.id}`} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-medium text-[#8A6A35] hover:bg-[#F6EEDD]">Open</Link> },
  ];

  return <ListPage eyebrow="Engagement" title="Contact inquiries" description="Messages sent through the storefront contact form." rows={rows} columns={columns} meta={meta} isLoading={isLoading} error={error} search={search} onSearch={setSearch} scroll={scroll} empty="No messages yet" />;
}
