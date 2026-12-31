"use client";

import { useEffect, useMemo, useState } from "react";
import ConfirmButton from "@/components/admin/ConfirmButton";
import ListPage from "@/components/admin/ListPage";
import Toggle from "@/components/admin/Toggle";
import { CheckField, Drawer, FormGrid, FormSection, MultiSelect, MultiSelectField, categoryTree, RowEditButton, SelectField, TextArea, TextField, blankToUndefined, fromDateTimeInput, toDateTimeInput } from "@/components/admin/form";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Badge, Button, Spinner, formatDate, formatMoney, type Column } from "@/components/admin/ui";
import { fetchCategoryLookup, selectCategoryLookup } from "@/slice/CategorySlice";
import { fetchProductLookup, selectCmsProductLookup } from "@/slice/CmsProductSlice";
import {
  assignCouponUsers,
  clearCouponError,
  createCoupon,
  deleteCoupon,
  fetchCouponById,
  fetchCoupons,
  fetchMoreCoupons,
  selectCouponIsAssigning,
  selectCouponState,
  updateCoupon,
} from "@/slice/CouponSlice";
import { fetchCustomerLookup, selectCustomerLookup } from "@/slice/CustomerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CatalogQuery, Coupon, CouponInput } from "@/types/models";

/** Same rule as the API: up to 8 digits and 2 decimals. */
const MONEY = /^\d{1,8}(\.\d{1,2})?$/;
const CODE = /^[A-Za-z0-9_-]+$/;

/** Customers allowed to use a private coupon: search storefront accounts, tick to assign. */
function CouponAudience({ coupon }: { coupon: Coupon }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const customers = useAppSelector(selectCustomerLookup);
  const isAssigning = useAppSelector(selectCouponIsAssigning);
  const [query, setQuery] = useState("");
  const saved = useMemo(() => (coupon.assignments ?? []).map((a) => a.user_id), [coupon.assignments]);
  const [selected, setSelected] = useState<string[]>(saved);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => void dispatch(fetchCustomerLookup(query.trim() || undefined)), 300);
    return () => clearTimeout(timer);
  }, [dispatch, query]);

  // Assigned customers always appear, even when they don't match the search.
  const options = useMemo(() => {
    const map = new Map<string, { value: string; label: string; sub?: string }>();
    for (const a of coupon.assignments ?? []) {
      map.set(a.user_id, { value: a.user_id, label: a.user?.name || a.user?.email || t("coupons.audience.customer_id", "Customer #{id}", { id: a.user_id }), sub: a.used_at ? t("coupons.audience.used_on", "{email} · used {date}", { email: a.user?.email ?? "", date: formatDate(a.used_at) }) : (a.user?.email ?? "") });
    }
    for (const c of customers) if (!map.has(c.id)) map.set(c.id, { value: c.id, label: c.name || c.email, sub: c.email });
    return [...map.values()];
  }, [coupon.assignments, customers, t]);

  const dirty = [...selected].sort().join(",") !== [...saved].sort().join(",");

  async function save() {
    const result = await dispatch(assignCouponUsers({ id: coupon.id, userIds: selected }));
    if (assignCouponUsers.fulfilled.match(result)) setNotice(selected.length ? t("coupons.audience.private_to", "Private to {count} customer(s).", { count: selected.length }) : t("coupons.audience.public_again", "Coupon is public again."));
  }

  return (
    <FormSection title={t("coupons.audience.title", "Audience")} description={t("coupons.audience.description", "Assign customers to make the coupon private to them. No one assigned = anyone can use it.")}>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("coupons.audience.search_placeholder", "Search customers by name or email…")} aria-label={t("coupons.audience.search", "Search customers")} className="h-10 w-full rounded-lg border border-[#D9CFBC] px-3 text-sm" />
      <MultiSelect label={t("coupons.audience.customers", "Customers")} options={options} selected={selected} onChange={setSelected} emptyText={t("coupons.audience.no_customers", "No customers found")} maxHeight={200} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-[#1F6B3A]">{notice}</span>
        <Button variant="secondary" onClick={save} disabled={!dirty || isAssigning}>
          {isAssigning ? t("common.saving", "Saving…") : t("coupons.audience.save", "Save audience")}
        </Button>
      </div>
    </FormSection>
  );
}

function CouponForm({ coupon, onClose, onCreated }: { coupon: Coupon | null; onClose: () => void; onCreated?: (id: string) => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { isCreating, isUpdating, updateError } = useAppSelector(selectCouponState);
  const products = useAppSelector(selectCmsProductLookup);
  const categories = useAppSelector(selectCategoryLookup);
  const can = useCan("COUPONS");
  const isNew = !coupon;
  const [form, setForm] = useState({
    code: coupon?.code ?? "",
    description: coupon?.description ?? "",
    discount_type: (coupon?.discount_type ?? "PERCENT") as "PERCENT" | "FIXED",
    discount_value: coupon ? String(Number(coupon.discount_value)) : "",
    max_discount_amount: coupon?.max_discount_amount ? String(Number(coupon.max_discount_amount)) : "",
    min_order_amount: coupon && Number(coupon.min_order_amount) ? String(Number(coupon.min_order_amount)) : "",
    starts_at: toDateTimeInput(coupon?.starts_at),
    expires_at: toDateTimeInput(coupon?.expires_at),
    max_redemptions: coupon?.max_redemptions ? String(coupon.max_redemptions) : "",
    is_active: coupon?.is_active ?? true,
  });
  const [productIds, setProductIds] = useState<string[]>(coupon?.product_ids ?? []);
  const [categoryIds, setCategoryIds] = useState<string[]>(coupon?.category_ids ?? []);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  function validate() {
    if (!CODE.test(form.code)) return t("coupons.error.code", "Code may contain only letters, digits, dash and underscore.");
    if (!MONEY.test(form.discount_value)) return t("coupons.error.value", "Discount value must be a number.");
    if (form.discount_type === "PERCENT" && Number(form.discount_value) > 100) return t("coupons.error.percent_max", "A percentage discount can't exceed 100.");
    if (form.max_discount_amount && !MONEY.test(form.max_discount_amount)) return t("coupons.error.max_discount", "Max discount must be a number.");
    if (form.min_order_amount && !MONEY.test(form.min_order_amount)) return t("coupons.error.min_order", "Minimum order must be a number.");
    if (form.max_redemptions && !/^[1-9]\d*$/.test(form.max_redemptions)) return t("coupons.error.max_uses", "Max uses must be a whole number of 1 or more.");
    if (form.starts_at && form.expires_at && new Date(form.expires_at) <= new Date(form.starts_at)) return t("coupons.error.dates", "The end date must be after the start date.");
    return null;
  }

  async function submit() {
    const problem = validate();
    setError(problem);
    if (problem) return;
    const input: CouponInput = {
      code: form.code.toUpperCase(),
      description: form.description.trim(),
      discount_type: form.discount_type,
      discount_value: form.discount_value,
      max_discount_amount: form.max_discount_amount || null,
      min_order_amount: form.min_order_amount || "0",
      starts_at: fromDateTimeInput(form.starts_at),
      expires_at: fromDateTimeInput(form.expires_at),
      max_redemptions: form.max_redemptions ? Number(form.max_redemptions) : null,
      is_active: form.is_active,
      product_ids: productIds,
      category_ids: categoryIds,
    };
    if (isNew) {
      // Create: leave empty limits out rather than sending nulls.
      const result = await dispatch(
        createCoupon({
          ...input,
          description: blankToUndefined(form.description),
          max_discount_amount: form.max_discount_amount || undefined,
          starts_at: form.starts_at ? input.starts_at : undefined,
          expires_at: form.expires_at ? input.expires_at : undefined,
          max_redemptions: input.max_redemptions ?? undefined,
        }),
      );
      // Stay open on the new coupon so customers can be assigned.
      if (createCoupon.fulfilled.match(result)) onCreated?.(result.payload.data.id);
      return;
    }
    const result = await dispatch(updateCoupon({ id: coupon.id, input }));
    if (updateCoupon.fulfilled.match(result)) onClose();
  }

  return (
    <Drawer
      open
      wide
      eyebrow={t("nav.task.sales", "Sales")}
      title={isNew ? t("coupons.new", "New coupon") : t("coupons.edit_title", "Edit {code}", { code: coupon.code })}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={isNew ? t("coupons.create", "Create coupon") : t("common.save_changes", "Save changes")}
      isSubmitting={isCreating || isUpdating}
      submitDisabled={!form.code || !form.discount_value}
      error={error ?? updateError}
      footerExtra={coupon ? <span className="text-xs text-[#8F8676]">{t("coupons.used_times", "Used {count} time(s)", { count: coupon.redemption_count })}</span> : null}
    >
      <FormGrid cols={3}>
        <TextField label={t("common.code", "Code")} required value={form.code} onChange={(v) => set({ code: v.toUpperCase() })} placeholder="WINTER10" />
        <SelectField
          label={t("common.type", "Type")}
          value={form.discount_type}
          onChange={(v) => set({ discount_type: v as "PERCENT" | "FIXED" })}
          options={[
            { value: "PERCENT", label: t("coupons.type.percent", "Percent off") },
            { value: "FIXED", label: t("coupons.type.fixed", "Fixed KWD off") },
          ]}
        />
        <TextField label={form.discount_type === "PERCENT" ? t("coupons.value_percent", "Value (%)") : t("coupons.value_kwd", "Value (KWD)")} required inputMode="decimal" value={form.discount_value} onChange={(v) => set({ discount_value: v })} />
      </FormGrid>
      <TextArea label={t("common.description", "Description")} value={form.description} onChange={(v) => set({ description: v })} rows={2} hint={t("coupons.description_hint", "Internal note, or shown to customers in their coupon list.")} />
      <FormSection title={t("coupons.limits", "Limits")}>
        <FormGrid cols={3}>
          <TextField label={t("coupons.max_discount", "Max discount (KWD)")} inputMode="decimal" value={form.max_discount_amount} onChange={(v) => set({ max_discount_amount: v })} placeholder={t("coupons.no_cap", "No cap")} />
          <TextField label={t("coupons.min_order", "Min. order (KWD)")} inputMode="decimal" value={form.min_order_amount} onChange={(v) => set({ min_order_amount: v })} placeholder="0" />
          <TextField label={t("coupons.max_uses", "Max uses")} inputMode="numeric" value={form.max_redemptions} onChange={(v) => set({ max_redemptions: v })} placeholder={t("coupons.unlimited", "Unlimited")} />
        </FormGrid>
        <FormGrid>
          <TextField label={t("coupons.starts", "Starts")} type="datetime-local" value={form.starts_at} onChange={(v) => set({ starts_at: v })} />
          <TextField label={t("coupons.expires", "Expires")} type="datetime-local" value={form.expires_at} onChange={(v) => set({ expires_at: v })} />
        </FormGrid>
        <CheckField label={t("common.active", "Active")} checked={form.is_active} onChange={(v) => set({ is_active: v })} />
      </FormSection>
      <FormSection title={t("coupons.restrict", "Restrict to")} description={t("coupons.restrict_hint", "Leave both empty to apply to the whole cart.")}>
        <FormGrid>
          <MultiSelectField label={t("coupons.products", "Products")} options={products.map((p) => ({ value: p.id, label: p.name, description: p.model_no }))} value={productIds} onChange={setProductIds} placeholder={t("coupons.any_product", "Any product")} />
          <MultiSelectField label={t("coupons.categories", "Categories")} options={categoryTree(categories)} value={categoryIds} onChange={setCategoryIds} placeholder={t("coupons.any_category", "Any category")} />
        </FormGrid>
      </FormSection>
      {coupon && can.update ? <CouponAudience key={coupon.updated_at} coupon={coupon} /> : isNew ? <p className="text-xs text-[#8F8676]">{t("coupons.assign_after_create", "After creating the coupon you can assign it to specific customers.")}</p> : null}
    </Drawer>
  );
}

function CouponDrawer({ editing, onClose }: { editing: Coupon | "new"; onClose: () => void }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { current, isDetailLoading, error } = useAppSelector(selectCouponState);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const id = editing === "new" ? createdId : editing.id;

  useEffect(() => {
    dispatch(clearCouponError());
    void dispatch(fetchProductLookup());
    void dispatch(fetchCategoryLookup());
    if (editing !== "new") void dispatch(fetchCouponById(editing.id));
  }, [dispatch, editing]);

  // After a create the slice holds the new coupon as `current`: keep the drawer open on it.
  if (!id) return <CouponForm coupon={null} onClose={onClose} onCreated={setCreatedId} />;
  if (isDetailLoading || current?.id !== id) {
    return (
      <Drawer open title={t("coupons.edit", "Edit coupon")} onClose={onClose} error={isDetailLoading ? null : error}>
        {isDetailLoading || !error ? <Spinner /> : null}
      </Drawer>
    );
  }
  return <CouponForm key={current.id} coupon={current} onClose={onClose} />;
}

export default function CouponsPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const { items, meta, isLoading, error, updateError } = useAppSelector(selectCouponState);
  const can = useCan("COUPONS");
  const { search, setSearch, scroll } = useListPage<CatalogQuery>((q) => fetchCoupons(q), { more: fetchMoreCoupons, meta });
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);

  function open(next: Coupon | "new") {
    dispatch(clearCouponError());
    setEditing(next);
  }

  const columns: Column<Coupon>[] = [
    { key: "c", header: t("common.code", "Code"), render: (c) => <div><code className="font-medium">{c.code}</code>{c.description ? <p className="max-w-[220px] truncate text-xs text-[#8F8676]">{c.description}</p> : null}</div> },
    { key: "d", header: t("coupons.col.discount", "Discount"), render: (c) => (c.discount_type === "PERCENT" ? `${Number(c.discount_value)}%` : formatMoney(c.discount_value)) },
    { key: "m", header: t("coupons.col.min_order", "Min. order"), render: (c) => (Number(c.min_order_amount) ? formatMoney(c.min_order_amount) : "—") },
    { key: "u", header: t("coupons.col.used", "Used"), render: (c) => `${c.redemption_count}${c.max_redemptions ? ` / ${c.max_redemptions}` : ""}` },
    { key: "e", header: t("coupons.col.valid", "Valid"), render: (c) => <span className="text-xs">{formatDate(c.starts_at)} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span> {formatDate(c.expires_at)}</span> },
    { key: "p", header: t("coupons.audience.title", "Audience"), render: (c) => (c.is_private ? <Badge tone="gold">{t("coupons.col.customers_count", "{count} customers", { count: c.assigned_users ?? 0 })}</Badge> : <Badge>{t("coupons.col.everyone", "Everyone")}</Badge>) },
    { key: "a", header: t("common.active", "Active"), render: (c) => <Toggle label={t("coupons.active_toggle", "Active: {code}", { code: c.code })} checked={c.is_active} disabled={!can.update} onChange={(v) => dispatch(updateCoupon({ id: c.id, input: { is_active: v } }))} /> },
    {
      key: "x",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (c) => (
        <span className="inline-flex gap-1">
          {can.update ? <RowEditButton onClick={() => open(c)} /> : null}
          {can.delete && !c.redemption_count ? <ConfirmButton onConfirm={() => dispatch(deleteCoupon(c.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListPage
      eyebrow={t("nav.task.sales", "Sales")}
      title={t("coupons.title", "Coupons")}
      description={t("coupons.description", "Percentage or fixed discounts, optionally limited by date, uses, products or customers.")}
      rows={items}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={editing ? null : (error ?? updateError)}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      empty={t("coupons.empty", "No coupons yet")}
      actions={can.create ? <Button onClick={() => open("new")}>{t("coupons.new_button", "+ New coupon")}</Button> : null}
    >
      {editing ? <CouponDrawer key={editing === "new" ? "new" : editing.id} editing={editing} onClose={() => setEditing(null)} /> : null}
    </ListPage>
  );
}
