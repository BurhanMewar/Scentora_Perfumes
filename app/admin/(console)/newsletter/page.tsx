"use client";

import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { ActiveBadge, formatDate, type Column } from "@/components/admin/ui";
import { deleteSubscriber, fetchMoreSubscribers, fetchSubscribers, selectNewsletterError, selectSubscriberMeta, selectSubscribers, selectSubscribersIsLoading } from "@/slice/NewsletterSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { NewsletterSubscriber } from "@/types/models";

export default function NewsletterPage() {
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectSubscribers);
  const meta = useAppSelector(selectSubscriberMeta);
  const isLoading = useAppSelector(selectSubscribersIsLoading);
  const error = useAppSelector(selectNewsletterError);
  const can = useCan("NEWSLETTER");
  const { search, setSearch, scroll } = useListPage<ListQuery & { search?: string }>((q) => fetchSubscribers(q), { limit: 25, more: fetchMoreSubscribers, meta });

  const columns: Column<NewsletterSubscriber>[] = [
    { key: "e", header: "Email", render: (s) => <span className="font-medium">{s.email}</span> },
    { key: "s", header: "Subscribed", render: (s) => formatDate(s.subscribed_at) },
    { key: "a", header: "Status", render: (s) => <ActiveBadge active={s.is_active} on="Subscribed" off="Unsubscribed" /> },
    { key: "x", header: "", className: "text-right", render: (s) => (can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteSubscriber(s.id))} /> : null) },
  ];

  return <ListPage eyebrow="Engagement" title="Newsletter" description="Sign-ups from the storefront footer." rows={rows} columns={columns} meta={meta} isLoading={isLoading} error={error} search={search} onSearch={setSearch} scroll={scroll} empty="No subscribers yet" />;
}
