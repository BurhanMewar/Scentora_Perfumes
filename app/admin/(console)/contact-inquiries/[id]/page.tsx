"use client";

import { use, useEffect, useState } from "react";
import { TextArea } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { Alert, Button, Card, CardHeader, PageHeader, Spinner, StatusBadge, formatDate, useStatusLabel } from "@/components/admin/ui";
import Select from "@/components/ui/Select";
import { fetchInquiryById, selectCurrentInquiry, selectInquiryError, selectInquiryIsUpdating, updateInquiry } from "@/slice/InquirySlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ContactInquiry, InquiryStatus } from "@/types/models";

const STATUSES: InquiryStatus[] = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"];

function Handling({ inquiry }: { inquiry: ContactInquiry }) {
  const t = useAdminT();
  const statusLabel = useStatusLabel();
  const dispatch = useAppDispatch();
  const isUpdating = useAppSelector(selectInquiryIsUpdating);
  const can = useCan("CONTACT_INQUIRIES");
  const [note, setNote] = useState(inquiry.admin_note ?? "");
  const [saved, setSaved] = useState(false);
  const dirty = note !== (inquiry.admin_note ?? "");

  async function saveNote() {
    const result = await dispatch(updateInquiry({ id: inquiry.id, input: { admin_note: note } }));
    setSaved(updateInquiry.fulfilled.match(result));
  }

  return (
    <Card>
      <CardHeader title={t("inquiries.detail.handling", "Handling")} />
      <div className="space-y-4 p-5">
        {can.update ? (
          <Select
            label={t("common.status", "Status")}
            className="text-sm"
            value={inquiry.status}
            onChange={(v) => v && dispatch(updateInquiry({ id: inquiry.id, input: { status: v as InquiryStatus } }))}
            options={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
            disabled={isUpdating}
          />
        ) : (
          <StatusBadge status={inquiry.status} />
        )}
        <TextArea label={t("inquiries.detail.internal_note", "Internal note")} value={note} onChange={(v) => (setNote(v), setSaved(false))} rows={6} hint={t("inquiries.detail.note_hint", "Only staff see this note.")} />
        {can.update ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#1F6B3A]">{saved && !dirty ? t("inquiries.detail.note_saved", "Note saved.") : ""}</span>
            <Button onClick={saveNote} disabled={!dirty || isUpdating}>{isUpdating ? t("common.saving", "Saving…") : t("inquiries.detail.save_note", "Save note")}</Button>
          </div>
        ) : null}
        <p className="text-xs text-[#8F8676]">{t("inquiries.detail.last_updated", "Last updated {date}", { date: formatDate(inquiry.updated_at) })}</p>
      </div>
    </Card>
  );
}

export default function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const inquiry = useAppSelector(selectCurrentInquiry);
  const error = useAppSelector(selectInquiryError);

  useEffect(() => {
    void dispatch(fetchInquiryById(id));
  }, [dispatch, id]);

  if (error && inquiry?.id !== id) return <Alert>{error}</Alert>;
  if (!inquiry || inquiry.id !== id) return <Spinner label={t("inquiries.detail.loading", "Loading message")} />;

  return (
    <>
      <PageHeader
        eyebrow={t("inquiries.detail.received", "Received {date}", { date: formatDate(inquiry.created_at) })}
        title={inquiry.subject}
        crumb={inquiry.subject}
        actions={
          <>
            <StatusBadge status={inquiry.status} />
            <Button variant="ghost" href="/admin/contact-inquiries"><span aria-hidden="true" className="inline-block rtl:-scale-x-100">←</span> {t("inquiries.detail.all", "All messages")}</Button>
          </>
        }
      />
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title={t("inquiries.col.message", "Message")} />
          <div className="space-y-4 p-5">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[120px_1fr]">
              <dt className="text-[#5E5A52]">{t("inquiries.col.from", "From")}</dt>
              <dd className="font-medium">{inquiry.name}</dd>
              <dt className="text-[#5E5A52]">{t("common.email", "Email")}</dt>
              <dd><a href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: ${inquiry.subject}`)}`} className="text-[#8A6A35] hover:underline">{inquiry.email}</a></dd>
              {inquiry.phone ? (
                <>
                  <dt className="text-[#5E5A52]">{t("inquiries.detail.phone", "Phone")}</dt>
                  <dd dir="ltr" className="text-start"><a href={`tel:${inquiry.phone}`} className="text-[#8A6A35] hover:underline">{inquiry.phone}</a></dd>
                </>
              ) : null}
            </dl>
            <p className="whitespace-pre-wrap rounded-lg bg-[#FBF8F2] p-4 text-sm leading-relaxed text-[#2A2620]">{inquiry.message}</p>
          </div>
        </Card>
        <Handling key={inquiry.id} inquiry={inquiry} />
      </div>
    </>
  );
}
