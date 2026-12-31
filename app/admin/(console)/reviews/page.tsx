"use client";

import { useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, formatDate, type Column } from "@/components/admin/ui";
import { deleteCmsReview, fetchCmsReviews, fetchMoreCmsReviews, moderateReview, selectCmsReviewError, selectCmsReviewMeta, selectCmsReviews, selectCmsReviewsIsLoading } from "@/slice/CmsReviewSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsReview, CmsReviewQuery } from "@/types/models";

export default function ReviewsPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectCmsReviews);
  const meta = useAppSelector(selectCmsReviewMeta);
  const isLoading = useAppSelector(selectCmsReviewsIsLoading);
  const error = useAppSelector(selectCmsReviewError);
  const can = useCan("REVIEWS");
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const { scroll } = useListPage<CmsReviewQuery>((q) => fetchCmsReviews(q), { filters: hiddenOnly ? { is_approved: false } : {}, searchKey: null, more: fetchMoreCmsReviews, meta });

  const columns: Column<CmsReview>[] = [
    { key: "p", header: t("reviews.col.product", "Product"), render: (r) => <span className="font-medium">{r.product?.name}</span> },
    { key: "r", header: t("reviews.col.rating", "Rating"), render: (r) => <span className="text-[#B08D57]" aria-label={t("reviews.rating_aria", "{rating} out of 5", { rating: r.rating })}>{"★".repeat(r.rating)}<span className="text-[#ECE4D4]">{"★".repeat(5 - r.rating)}</span></span> },
    { key: "c", header: t("reviews.col.review", "Review"), className: "max-w-md", render: (r) => <div>{r.title ? <p className="font-medium">{r.title}</p> : null}<p className="line-clamp-2 text-[#4A443B]">{r.comment}</p></div> },
    { key: "a", header: t("reviews.col.author", "Author"), render: (r) => <div><p>{r.author?.name ?? r.author?.email}</p>{r.verified_purchase ? <Badge tone="green">{t("reviews.verified", "Verified")}</Badge> : null}</div> },
    { key: "d", header: t("common.date", "Date"), render: (r) => formatDate(r.created_at) },
    { key: "s", header: t("reviews.col.shown", "Shown"), render: (r) => <Toggle label={t("reviews.show_toggle", "Show review {id}", { id: r.id })} checked={r.is_approved} disabled={!can.update} onChange={(v) => dispatch(moderateReview({ id: r.id, isApproved: v }))} /> },
    { key: "x", header: "", className: "text-end", render: (r) => (can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteCmsReview(r.id))} /> : null) },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.sales", "Sales")}
      title={t("reviews.title", "Reviews")}
      description={t("reviews.description", "Turn a review off to hide it from the storefront.")}
      rows={rows}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={error}
      scroll={scroll}
      empty={t("reviews.empty", "No reviews yet")}
      toolbar={
        <label className="flex items-center gap-2 text-sm text-[#4A443B]">
          <input type="checkbox" checked={hiddenOnly} onChange={(e) => setHiddenOnly(e.target.checked)} className="accent-[#0B0B0B]" />
          {t("reviews.hidden_only", "Hidden only")}
        </label>
      }
    />
  );
}
