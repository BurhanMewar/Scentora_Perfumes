"use client";

import { type FormEvent, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, Card, type Column } from "@/components/admin/ui";
import { createFaq, deleteFaq, fetchFaqs, fetchMoreFaqs, selectFaqState, updateFaq } from "@/slice/FaqSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ContentQuery, Faq } from "@/types/models";

export default function FaqsPage() {
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, isCreating, error, updateError } = useAppSelector(selectFaqState);
  const can = useCan("FAQS");
  const { search, setSearch, scroll } = useListPage<ContentQuery>((q) => fetchFaqs(q), { limit: 50, more: fetchMoreFaqs, meta });
  const [form, setForm] = useState({ question: "", answer: "", category: "" });

  async function add(event: FormEvent) {
    event.preventDefault();
    const result = await dispatch(createFaq({ question: form.question, answer: form.answer, category: form.category || undefined }));
    if (createFaq.fulfilled.match(result)) setForm({ question: "", answer: "", category: "" });
  }

  const columns: Column<Faq>[] = [
    { key: "q", header: "Question", className: "max-w-lg", render: (f) => <div><p className="font-medium">{f.question}</p><p className="line-clamp-2 text-[#4A443B]">{f.answer}</p></div> },
    { key: "c", header: "Category", render: (f) => f.category ?? "General" },
    { key: "a", header: "Shown", render: (f) => <Toggle label={`Shown: ${f.question}`} checked={!!f.is_active} disabled={!can.update} onChange={(v) => dispatch(updateFaq({ id: f.id, input: { is_active: v } }))} /> },
    { key: "x", header: "", className: "text-right", render: (f) => (can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteFaq(f.id))} /> : null) },
  ];

  const field = "h-10 w-full rounded-lg border border-[#D9CFBC] px-3 text-sm";
  return (
    <ListPage eyebrow="Content" title="FAQs" description="Questions shown on the storefront FAQ page." rows={items} columns={columns} meta={meta} isLoading={isLoading} error={error ?? updateError} search={search} onSearch={setSearch} scroll={scroll} empty="No FAQs yet">
      {can.create ? (
        <Card className="mb-6">
          <form onSubmit={add} className="grid gap-3 p-5 md:grid-cols-[1fr_1fr_160px_auto] md:items-end">
            <label className="text-sm"><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Question</span><input required value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} className={field} /></label>
            <label className="text-sm"><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Answer</span><input required value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} className={field} /></label>
            <label className="text-sm"><span className="mb-1 block text-xs uppercase tracking-[0.14em] text-[#5E5A52]">Category</span><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Delivery" className={field} /></label>
            <Button type="submit" disabled={!form.question || !form.answer || isCreating}>Add</Button>
          </form>
        </Card>
      ) : null}
    </ListPage>
  );
}
