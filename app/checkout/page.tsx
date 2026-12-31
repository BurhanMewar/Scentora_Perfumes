"use client";

import { DEFAULT_COUNTRY } from "@/components/store/format";
import { Banknote, Check, ChevronDown, Lock, Ticket } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useMoney, useNumber } from "@/components/store/useMoney";
import { useT } from "@/i18n/I18nProvider";
import { fetchAddresses, selectAddresses } from "@/slice/AccountSlice";
import { selectCustomer, selectIsCustomerAuthenticated } from "@/slice/AuthSlice";
import { selectCart } from "@/slice/CartSlice";
import {
  fetchCheckoutQuote,
  placeOrder,
  selectCheckoutQuote,
  selectIsPlacingOrder,
  selectIsQuoting,
  selectPlacedOrder,
  selectPlaceOrderError,
} from "@/slice/CheckoutSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, Notice, PageTitle, sf } from "@/components/store/ui";

const inputClass = "sf-input";
const labelClass = "sf-label";

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector(selectCart);
  const quote = useAppSelector(selectCheckoutQuote);
  const isQuoting = useAppSelector(selectIsQuoting);
  const isPlacing = useAppSelector(selectIsPlacingOrder);
  const placeError = useAppSelector(selectPlaceOrderError);
  const placed = useAppSelector(selectPlacedOrder);
  const signedIn = useAppSelector(selectIsCustomerAuthenticated);
  const customer = useAppSelector(selectCustomer);
  const addresses = useAppSelector(selectAddresses);
  const ts = useT("storefront");
  const money = useMoney();
  const num = useNumber();

  const [coupon, setCoupon] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [addressChoice, setAddressId] = useState<string | null>(null);
  const defaults = { customer_name: customer?.name ?? "", email: customer?.email ?? "", phone: "", address_line1: "", address_line2: "", city: "", state: "", postal_code: "", country: DEFAULT_COUNTRY };
  type Field = keyof typeof defaults;
  const [edits, setEdits] = useState<Partial<Record<Field, string>>>({});
  // Labels from page-builder layout "checkout" (untouched labels keep the wording below).
  const t = usePageTexts("checkout");
  const form = Object.fromEntries(Object.keys(defaults).map((k) => [k, edits[k as Field] ?? defaults[k as Field]])) as typeof defaults;
  const set = (key: Field) => (e: { target: { value: string } }) => setEdits((f) => ({ ...f, [key]: e.target.value }));
  const preferredAddress = addresses.find((a) => a.is_default) ?? addresses[0];
  const addressId = addressChoice ?? preferredAddress?.id ?? "";

  const cartKey = cart.items.map((l) => `${l.variant_id}:${l.quantity}`).join(",");
  useEffect(() => {
    if (cartKey) void dispatch(fetchCheckoutQuote(coupon || undefined));
    // Re-quote when the bag changes; the coupon is applied explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, cartKey]);

  useEffect(() => {
    if (signedIn) void dispatch(fetchAddresses());
  }, [dispatch, signedIn]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const usingSaved = signedIn && addressId;
    await dispatch(
      placeOrder({
        customer_name: form.customer_name,
        email: form.email || undefined,
        phone: form.phone,
        coupon_code: quote?.coupon?.valid ? quote.coupon.code : undefined,
        ...(usingSaved
          ? { address_id: addressId }
          : {
              shipping_address: {
                address_line1: form.address_line1,
                address_line2: form.address_line2 || undefined,
                city: form.city,
                state: form.state || undefined,
                postal_code: form.postal_code || undefined,
                country: form.country,
              },
            }),
      }),
    );
  }

  if (placed) {
    return (
      <main className={`${sf.container} max-w-2xl py-10`}>
        <div className="sf-glass-strong rounded-[28px] px-6 py-12 text-center sm:px-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#E5F4EA] text-[#1F6B3A]" aria-hidden="true">
            <Check size={26} strokeWidth={1.6} />
          </span>
          <p className="eyebrow mt-5">{t("success_title", "Thank you")}</p>
          <h1 className="sf-dot mt-2 font-display text-[32px] font-normal sm:text-[38px]">{ts("checkout.placed_title", "Your order is placed")}</h1>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-[#5E5A52]">
            {ts("checkout.placed_order", "Order")}{" "}
            <span dir="ltr" className="font-medium text-[#0B0B0B]">
              {placed.order_number}
            </span>{" "}
            · {ts("checkout.placed_body", "{total}, payable on delivery.", { total: money(placed.total_amount) })}
            {placed.customer_email ? (
              <>
                {" "}
                {ts("checkout.placed_confirmation", "A confirmation is on its way to")} <span dir="ltr">{placed.customer_email}</span>.
              </>
            ) : null}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={signedIn ? `/account/orders/${placed.id}` : `/track-order?order=${placed.order_number}`} className={sf.btnPrimary}>
              {ts("checkout.track_order", "Track order")}
            </Link>
            <Link href="/shop" className={sf.btnSecondary}>
              {t("success_cta", ts("checkout.continue_shopping", "Continue shopping"))}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!cart.items.length) {
    return (
      <main className={`${sf.container} max-w-2xl py-10`}>
        <div className="sf-glass rounded-[28px]">
          <EmptyState
            title={ts("cart.empty_title", "Your bag is empty")}
            body={ts("checkout.empty_body", "Add a fragrance to check out.")}
            action={
              <Link href="/shop" className={sf.btnPrimary}>
                {ts("cart.discover", "Discover the collection")}
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  const useSaved = signedIn && addressId;
  const lines = quote?.items ?? cart.items;
  const total = money(quote?.total_amount ?? cart.subtotal);

  const summary = (
    <>
      <ul className="space-y-3">
        {lines.map((l) => (
          <li key={l.variant_id} className="flex items-center gap-3 text-[13px]">
            <span className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.image_url ?? "/images/perfume-bottle.webp"} alt="" width={56} height={70} className="h-[70px] w-14 rounded-xl bg-[#FBF8F2] object-cover" />
              <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#0B0B0B] px-1 text-[10px] text-white">{num(l.quantity)}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{l.product_name}</span>
              <span className="block text-[#5E5A52]">{l.variant_name}</span>
            </span>
            <span className="shrink-0">{money(l.line_total)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex h-12 items-center gap-1 rounded-full border border-[#E2D6BF] bg-white/85 p-1 ps-4 focus-within:border-[#B08D57]">
        <label htmlFor="coupon" className="sr-only">
          {t("coupon_label", "Coupon code")}
        </label>
        <Ticket size={15} className="shrink-0 text-[#B08D57]" aria-hidden="true" />
        <input
          id="coupon"
          value={coupon}
          onChange={(e) => setCoupon(e.target.value.toUpperCase())}
          placeholder={t("coupon_label", "Coupon code")}
          className="h-full min-w-0 flex-1 bg-transparent px-1 text-[13px] uppercase outline-none placeholder:normal-case placeholder:text-[#8F8676]"
        />
        <button type="button" disabled={!coupon || isQuoting} onClick={() => dispatch(fetchCheckoutQuote(coupon))} className="sf-btn sf-btn-dark h-10 min-h-10 px-4">
          {t("coupon_apply", "Apply")}
        </button>
      </div>
      {quote?.coupon ? (
        <p className={`mt-2 text-[12px] ${quote.coupon.valid ? "text-[#1F6B3A]" : "text-[#A3271B]"}`}>{quote.coupon.valid ? ts("checkout.coupon_applied", "{code} applied", { code: quote.coupon.code }) : quote.coupon.error}</p>
      ) : null}

      <dl className="mt-5 space-y-2 border-t border-[#EFE5D2] pt-4 text-[14px]">
        <div className="flex justify-between">
          <dt>{t("subtotal", "Subtotal")}</dt>
          <dd>{money(quote?.subtotal ?? cart.subtotal)}</dd>
        </div>
        {quote && Number(quote.discount_amount) > 0 ? (
          <div className="flex justify-between text-[#1F6B3A]">
            <dt>{t("discount", "Discount")}</dt>
            <dd>− {money(quote.discount_amount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt>{t("delivery", "Delivery")}</dt>
          <dd>{quote ? (Number(quote.shipping_fee) ? money(quote.shipping_fee) : t("delivery_free", "Complimentary")) : "—"}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-[#EFE5D2] pt-3 text-[16px]">
          <dt>{t("total", "Total")}</dt>
          <dd className="font-display text-[24px]">{total}</dd>
        </div>
      </dl>
    </>
  );

  const placeLabel = isPlacing ? ts("checkout.placing", "Placing order…") : t("place_order", ts("checkout.place_order", "Place order"));

  return (
    <>
      <StoreBreadcrumbs items={[{ label: ts("header.bag", "Bag"), href: "/cart" }, { label: ts("checkout.title", "Checkout") }]} contained />
      <main className={`${sf.container} max-w-[1160px] pb-28 lg:pb-14`}>
        <PageTitle
          center
          eyebrow={
            <span className="inline-flex items-center gap-1.5">
              <Lock size={12} aria-hidden="true" /> {t("secure_note", "Secure checkout")}
            </span>
          }
          title={t("title", "Checkout")}
          className="py-8 sm:py-10"
        />

        <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
          {/* mobile: collapsible order summary on top */}
          <div className="sf-glass-strong rounded-[22px] lg:hidden">
            <button type="button" aria-expanded={summaryOpen} aria-controls="checkout-summary-mobile" onClick={() => setSummaryOpen((o) => !o)} className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-start">
              <span className="min-w-0 text-[12px] uppercase tracking-[0.16em] text-[#4A443B]">{summaryOpen ? ts("checkout.hide_summary", "Hide summary") : ts("checkout.order_summary", "Order summary")}</span>
              <span className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-[18px]">
                {total}
                <ChevronDown size={16} className={`text-[#7A5A28] transition-transform ${summaryOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </span>
            </button>
            <div id="checkout-summary-mobile" hidden={!summaryOpen} className="border-t border-[#EFE5D2] px-5 py-4">
              {summary}
            </div>
          </div>

          <div className="space-y-4">
            {!signedIn ? (
              <Notice tone="gold">
                {ts("checkout.have_account", "Have an account?")}{" "}
                <Link href="/account/login?next=/checkout" className="font-medium text-[#7A5A28] underline underline-offset-4">
                  {ts("header.sign_in", "Sign in")}
                </Link>{" "}
                {ts("checkout.guest_note", "for saved addresses and order history. Or continue as a guest.")}
              </Notice>
            ) : null}

            <fieldset className="sf-glass-strong space-y-4 rounded-[24px] p-5 sm:p-6">
              <legend className="sr-only">{t("contact_heading", "Contact")}</legend>
              <StepTitle n={1} title={t("contact_heading", "Contact")} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  {t("name_label", "Full name")}
                  <input required value={form.customer_name} onChange={set("customer_name")} className={inputClass} autoComplete="name" />
                </label>
                <label className={labelClass}>
                  {t("phone_label", "Phone")}
                  <input required type="tel" value={form.phone} onChange={set("phone")} className={inputClass} autoComplete="tel" placeholder="+965…" dir="ltr" />
                </label>
              </div>
              <label className={labelClass}>
                {t("email_label", "Email")} {signedIn ? ts("common.optional", "(optional)") : ""}
                <input type="email" required={!signedIn} value={form.email} onChange={set("email")} className={inputClass} autoComplete="email" />
              </label>
            </fieldset>

            <fieldset className="sf-glass-strong space-y-4 rounded-[24px] p-5 sm:p-6">
              <legend className="sr-only">{t("address_heading", "Delivery address")}</legend>
              <StepTitle n={2} title={t("address_heading", "Delivery address")} />
              {signedIn && addresses.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {addresses.map((a) => (
                    <label
                      key={a.id}
                      className={`flex cursor-pointer gap-3 rounded-2xl border p-4 text-[14px] transition ${addressId === a.id ? "border-[#B08D57] bg-[#FBF5EA] shadow-[0_0_0_3px_rgba(176,141,87,0.14)]" : "border-[#E2D6BF] bg-white/70 hover:border-[#D9C08A]"}`}
                    >
                      <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 h-4 w-4 accent-[#8A6A35]" />
                      <span className="min-w-0">
                        <span className="block">{a.full_name}</span>
                        <span className="block text-[13px] text-[#5E5A52]">{[a.address_line1, a.address_line2, a.city, a.country].filter(Boolean).join(", ")}</span>
                      </span>
                    </label>
                  ))}
                  <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border p-4 text-[14px] transition ${!addressId ? "border-[#B08D57] bg-[#FBF5EA]" : "border-[#E2D6BF] bg-white/70 hover:border-[#D9C08A]"}`}>
                    <input type="radio" name="address" checked={!addressId} onChange={() => setAddressId("")} className="h-4 w-4 accent-[#8A6A35]" />
                    {ts("checkout.different_address", "Use a different address")}
                  </label>
                </div>
              ) : null}
              {!useSaved ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={`${labelClass} sm:col-span-2`}>
                    {ts("checkout.address", "Address")}
                    <input required value={form.address_line1} onChange={set("address_line1")} className={inputClass} autoComplete="address-line1" placeholder={t("address_placeholder", "Block, street, building")} />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    {ts("checkout.address_line2", "Apartment, floor (optional)")}
                    <input value={form.address_line2} onChange={set("address_line2")} className={inputClass} autoComplete="address-line2" />
                  </label>
                  <label className={labelClass}>
                    {ts("checkout.city", "City / area")}
                    <input required value={form.city} onChange={set("city")} className={inputClass} autoComplete="address-level2" />
                  </label>
                  <label className={labelClass}>
                    {ts("checkout.governorate", "Governorate (optional)")}
                    <input value={form.state} onChange={set("state")} className={inputClass} autoComplete="address-level1" />
                  </label>
                  <label className={labelClass}>
                    {ts("checkout.postal_code", "Postal code (optional)")}
                    <input value={form.postal_code} onChange={set("postal_code")} className={inputClass} autoComplete="postal-code" />
                  </label>
                  <label className={labelClass}>
                    {ts("checkout.country", "Country")}
                    <input required value={form.country} onChange={set("country")} className={inputClass} autoComplete="country-name" />
                  </label>
                </div>
              ) : null}
            </fieldset>

            <fieldset className="sf-glass-strong rounded-[24px] p-5 sm:p-6">
              <legend className="sr-only">{t("payment_heading", "Payment")}</legend>
              <StepTitle n={3} title={t("payment_heading", "Payment")} />
              <div className="mt-4 flex items-center gap-4 rounded-2xl border border-[#B08D57] bg-[#FBF5EA] p-4 text-[14px] shadow-[0_0_0_3px_rgba(176,141,87,0.14)]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#7A5A28]" aria-hidden="true">
                  <Banknote size={18} strokeWidth={1.5} />
                </span>
                <span>
                  {t("cod_title", "Cash on delivery")}
                  <span className="block text-[12px] text-[#5E5A52]">{t("cod_body", "Pay in cash when your order arrives.")}</span>
                </span>
                <Check size={18} className="ms-auto text-[#7A5A28]" aria-hidden="true" />
              </div>
            </fieldset>
            {placeError ? <Notice className="lg:hidden">{placeError}</Notice> : null}
          </div>

          <aside className="sf-glass-strong hidden h-fit rounded-[26px] p-6 lg:sticky lg:top-[calc(var(--header-h,96px)+16px)] lg:block">
            <p className="sf-dot font-display text-[22px]">{t("summary_heading", "Your order")}</p>
            <div className="mt-5">{summary}</div>
            {placeError ? <Notice className="mt-4">{placeError}</Notice> : null}
            <button type="submit" disabled={isPlacing || isQuoting} className={`${sf.btnPrimary} mt-6 w-full`}>
              {placeLabel}
            </button>
            <p className="mt-3 text-center text-[11px] text-[#5E5A52]">{t("terms_note", "By placing your order you agree to our terms.")}</p>
          </aside>

          {/* mobile: sticky pay button above the tab bar */}
          <div className="fixed inset-x-0 bottom-[var(--sf-tabbar-h)] z-30 px-3 pb-1.5 lg:hidden">
            <div className="sf-glass-strong mx-auto max-w-[520px] rounded-full bg-[rgba(255,253,248,0.95)] p-1.5">
              <button type="submit" disabled={isPlacing || isQuoting} className={`${sf.btnPrimary} w-full`}>
                {placeLabel} · {total}
              </button>
            </div>
          </div>
        </form>
      </main>
    </>
  );
}

function StepTitle({ n, title }: { n: number; title: string }) {
  const num = useNumber();
  return (
    <p className="flex items-center gap-3 font-display text-[21px]" aria-hidden="true">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#F6EEDD] font-sans text-[13px] text-[#7A5A28]">{num(n)}</span>
      <span className="sf-dot">{title}</span>
    </p>
  );
}
