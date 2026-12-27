"use client";

import { type FormEvent, useEffect, useState } from "react";
import { resetEngagement, selectEngagement, sendContactMessage } from "@/slice/EngagementSlice";
import { errorMessage } from "@/slice/utils/createApiThunk";
import { selectSiteSettings } from "@/slice/ContentSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";

const emptyForm = { name: "", email: "", phone: "", subject: "", message: "" };

const fieldClass = "sf-input";
const labelClass = "sf-label";

/** Contact details (from site settings) beside the message form (POST /storefront/contact). */
export default function ContactForm() {
  const dispatch = useAppDispatch();
  const { isSendingContact, contactMessage } = useAppSelector(selectEngagement);
  const settings = useAppSelector(selectSiteSettings);
  const [form, setForm] = useState(emptyForm);
  const [sent, setSent] = useState(false);
  // Local, so a footer newsletter error (same slice) never shows up here.
  const [error, setError] = useState<string | null>(null);
  // Labels from page-builder layout "contact" (untouched labels keep the wording below).
  const t = usePageTexts("contact");

  useEffect(() => {
    dispatch(resetEngagement());
  }, [dispatch]);

  const set = (key: keyof typeof emptyForm) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(false);
    setError(null);
    const result = await dispatch(
      sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        message: form.message.trim(),
      }),
    );
    if (sendContactMessage.fulfilled.match(result)) {
      setForm(emptyForm);
      setSent(true);
    } else {
      setError(errorMessage(result.payload, "We couldn't send your message. Please try again."));
    }
  }

  const phone = settings.contact_phone || "+965 0000 0000";
  const email = settings.contact_email || "support@scentora.com";
  const whatsapp = (settings.whatsapp_number || "96500000000").replace(/[^\d]/g, "");

  const details = [
    { label: "Phone", value: phone, href: `tel:${phone.replace(/\s+/g, "")}` },
    { label: "Email", value: email, href: `mailto:${email}` },
    { label: "WhatsApp", value: "Chat with Scentora", href: `https://wa.me/${whatsapp}` },
    { label: "Location", value: "Kuwait" },
    { label: t("details_heading", "Customer care hours"), value: t("hours", "Saturday to Thursday, 10:00 AM – 8:00 PM") },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6">
      <aside className="sf-glass h-fit rounded-[26px] p-3">
        <dl className="space-y-1">
          {details.map((d) => (
            <div key={d.label} className="rounded-2xl px-4 py-3.5 transition hover:bg-white/60">
              <dt className="text-[10px] uppercase tracking-[0.24em] text-[#7A5A28]">{d.label}</dt>
              <dd className="mt-1 break-words text-[15px] text-[#0B0B0B]">
                {d.href ? (
                  <a href={d.href} className="underline-offset-4 hover:underline" {...(d.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                    {d.value}
                  </a>
                ) : (
                  d.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </aside>

      <form onSubmit={onSubmit} aria-labelledby="contact-form-title" className="sf-glass-strong rounded-[28px] p-5 sm:p-8">
        <h2 id="contact-form-title" className="sf-dot font-display text-[26px] font-normal sm:text-[30px]">
          {t("form_heading", "Send a message")}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label={t("name_label", "Name")} value={form.name} onChange={set("name")} autoComplete="name" required />
          <Field label={t("email_label", "Email")} type="email" value={form.email} onChange={set("email")} autoComplete="email" required />
          <Field label={t("phone_label", "Phone (optional)")} type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
          <Field label={t("subject_label", "Subject")} value={form.subject} onChange={set("subject")} required />
        </div>
        <label className={`${labelClass} mt-4`}>
          {t("message_label", "Message")}
          <textarea
            rows={6}
            required
            value={form.message}
            onChange={(e) => set("message")(e.target.value)}
            className="sf-input resize-y"
          />
        </label>

        <div aria-live="polite">
          {sent ? (
            <p className="mt-5 rounded-xl border border-[#CDE9D6] bg-[#F1FAF4] px-4 py-3 text-[13px] text-[#1F6B3A]">
              {t("success", contactMessage || "Thank you. Your message has been sent — we'll be in touch shortly.")}
            </p>
          ) : null}
          {error ? (
            <p className="mt-5 rounded-xl border border-[#F2C9C4] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A3271B]" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSendingContact}
          className="sf-btn sf-btn-primary mt-6 w-full sm:w-auto"
        >
          {isSendingContact ? "Sending…" : t("submit", "Send message")}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input type={type} value={value} required={required} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} className={fieldClass} />
    </label>
  );
}
