"use client";

import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { ActiveBadge, formatDate, type Column } from "@/components/admin/ui";
import { deleteSubscriber, fetchMoreSubscribers, fetchSubscribers, selectNewsletterError, selectSubscriberMeta, selectSubscribers, selectSubscribersIsLoading } from "@/slice/NewsletterSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ListQuery } from "@/types/api";
import type { NewsletterSubscriber } from "@/types/models";

export default function NewsletterPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectSubscribers);
  const meta = useAppSelector(selectSubscriberMeta);
  const isLoading = useAppSelector(selectSubscribersIsLoading);
  const error = useAppSelector(selectNewsletterError);
  const can = useCan("NEWSLETTER");
  const { search, setSearch, scroll } = useListPage<ListQuery & { search?: string }>((q) => fetchSubscribers(q), { limit: 25, more: fetchMoreSubscribers, meta });

  const columns: Column<NewsletterSubscriber>[] = [
    { key: "e", header: t("common.email", "Email"), render: (s) => <span className="font-medium">{s.email}</span> },
    { key: "s", header: t("newsletter.col.subscribed", "Subscribed"), render: (s) => formatDate(s.subscribed_at) },
    { key: "a", header: t("common.status", "Status"), render: (s) => <ActiveBadge active={s.is_active} on={t("newsletter.subscribed", "Subscribed")} off={t("newsletter.unsubscribed", "Unsubscribed")} /> },
    { key: "x", header: "", className: "text-end", render: (s) => (can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteSubscriber(s.id))} /> : null) },
  ];

  return <ListPage eyebrow={t("nav.task.engagement", "Engagement")} title={t("newsletter.title", "Newsletter")} description={t("newsletter.description", "Sign-ups from the storefront footer.")} rows={rows} columns={columns} meta={meta} isLoading={isLoading} error={error} search={search} onSearch={setSearch} scroll={scroll} empty={t("newsletter.empty", "No subscribers yet")} />;
}
