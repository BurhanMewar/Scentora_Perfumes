"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { fetchFaqs, selectFaqs } from "@/slice/ContentSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useT } from "@/i18n/I18nProvider";
import { EmptyState, Skeleton } from "./ui";

interface FaqItem {
  key: string;
  category: string;
  question: string;
  answer: string;
}

/**
 * FAQ accordion grouped by category, from the CMS FAQs only (translated by the API via X-Lang).
 * Skeleton while loading; an empty state when none are published.
 */
export default function FaqList() {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const faqs = useAppSelector(selectFaqs);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void dispatch(fetchFaqs()).finally(() => setLoaded(true));
  }, [dispatch]);

  const groups = useMemo(() => {
    const general = t("faq.general", "General");
    const items: FaqItem[] = [...faqs]
      .sort((a, b) => a.display_order - b.display_order)
      .map((f) => ({ key: String(f.id), category: f.category || general, question: f.question, answer: f.answer }));
    const map = new Map<string, FaqItem[]>();
    for (const item of items) map.set(item.category, [...(map.get(item.category) ?? []), item]);
    return [...map.entries()];
  }, [faqs, t]);

  if (!loaded && !faqs.length) {
    return (
      <div className="mt-8 space-y-3" aria-busy="true">
        <span className="sr-only" role="status">
          {t("faq.loading", "Loading questions")}
        </span>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-[18px]" />
        ))}
      </div>
    );
  }
  if (!groups.length) return <EmptyState title={t("faq.empty_title", "No questions yet")} body={t("faq.empty_body", "Our answers are on their way. In the meantime, our team is happy to help.")} />;

  return (
    <div className="mt-8 space-y-8" aria-busy={!loaded}>
      {groups.map(([category, items]) => (
        <section key={category}>
          <h2 className="eyebrow px-1">{category}</h2>
          <div className="sf-glass-strong mt-3 divide-y divide-[#EFE5D2] overflow-hidden rounded-[22px]">
            {items.map((item) => (
              <FaqRow key={item.key} item={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FaqRow({ item }: { item: FaqItem }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={open ? "bg-white/60" : ""}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-start text-[15px] text-[#0B0B0B] transition hover:bg-white/50 sm:px-6"
        >
          <span>{item.question}</span>
          <span
            aria-hidden
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[18px] font-light transition ${open ? "rotate-45 bg-[#B08D57] text-white" : "bg-[#F6EEDD] text-[#7A5A28]"}`}
          >
            +
          </span>
        </button>
      </h3>
      <div id={id} role="region" hidden={!open} className="px-5 pb-5 pe-14 text-[14px] leading-7 text-[#2A2620] sm:px-6 sm:pe-16">
        {item.answer}
      </div>
    </div>
  );
}
