"use client";

import Select from "@/components/ui/Select";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { fetchBrandLookup, selectBrandLookup } from "@/slice/BrandSlice";
import { fetchCategoryLookup, selectCategoryLookup } from "@/slice/CategorySlice";
import { fetchCollectionLookup, selectCollectionLookup } from "@/slice/CollectionSlice";
import {
  createCmsProduct,
  deleteCmsProduct,
  fetchProductLookup,
  saveProductImages,
  saveProductVariants,
  selectCmsProductIsCreating,
  selectCmsProductIsSavingImages,
  selectCmsProductIsSavingVariants,
  selectCmsProductIsUpdating,
  selectCmsProductLookup,
  selectCmsProductUpdateError,
  updateCmsProduct,
} from "@/slice/CmsProductSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsProductDetail, ImageInput, ProductInput, VariantInput } from "@/types/models";
import ConfirmButton from "./ConfirmButton";
import ImageUploadField from "./ImageUploadField";
import { CheckField, ChipsInput, FormGrid, MultiSelectField, SelectField, categoryTree, TextArea, TextField, blankToUndefined, inputClass, isImageUrl, slugify } from "./form";
import { type TFunction, useAdminT } from "./i18n";
import { Alert, Badge, Button, Card, CardHeader, PageHeader, formatMoney } from "./ui";
import { useCan } from "./useCan";

/** Same rule as the API: up to 8 digits and 2 decimals. */
const MONEY = /^\d{1,8}(\.\d{1,2})?$/;
const SIZE_UNITS = ["ml", "oz", "g"];

// ------------------------------------------------------------------ drafts

interface VariantDraft {
  key: string;
  id?: string;
  sku: string;
  name: string;
  size_value: string;
  size_unit: string;
  price: string;
  compare_at_price: string;
  purchase_price: string;
  stock: string;
  low_stock_threshold: string;
  is_active: boolean;
  /** Saved values, so unchanged stock isn't re-sent (stock edits overwrite the on-hand count). */
  original?: { stock: number; low_stock_threshold: number };
}

interface ImageDraft {
  key: string;
  image_url: string;
  alt_text: string;
  is_primary: boolean;
  cloudinary_public_id: string;
}

let keySeq = 0;
const nextKey = () => `k${++keySeq}`;

const emptyVariant = (sku = ""): VariantDraft => ({
  key: nextKey(),
  sku,
  name: "50 ml",
  size_value: "50",
  size_unit: "ml",
  price: "",
  compare_at_price: "",
  purchase_price: "",
  stock: "0",
  low_stock_threshold: "5",
  is_active: true,
});

function variantsFrom(product: CmsProductDetail | null): VariantDraft[] {
  if (!product) return [emptyVariant()];
  return [...product.variants]
    .sort((a, b) => a.display_order - b.display_order)
    .map((v) => ({
      key: nextKey(),
      id: v.id,
      sku: v.sku,
      name: v.name,
      size_value: String(Number(v.size_value)),
      size_unit: v.size_unit,
      price: String(v.price),
      compare_at_price: v.compare_at_price ? String(v.compare_at_price) : "",
      purchase_price: v.purchase_price && Number(v.purchase_price) ? String(v.purchase_price) : "",
      stock: String(v.stock),
      low_stock_threshold: String(v.low_stock_threshold),
      is_active: v.is_active,
      original: { stock: v.stock, low_stock_threshold: v.low_stock_threshold },
    }));
}

function imagesFrom(product: CmsProductDetail | null): ImageDraft[] {
  if (!product) return [];
  return [...product.images]
    .sort((a, b) => a.display_order - b.display_order)
    .map((img) => ({ key: nextKey(), image_url: img.image_url, alt_text: img.alt_text ?? "", is_primary: img.is_primary, cloudinary_public_id: img.cloudinary_public_id ?? "" }));
}

function variantErrors(rows: VariantDraft[], t: TFunction) {
  const errors: string[] = [];
  const skus = new Set<string>();
  rows.forEach((v, i) => {
    const n = i + 1;
    if (!v.sku.trim()) errors.push(t("products.variant_error.sku_required", "Size {n}: SKU is required", { n }));
    else if (skus.has(v.sku.trim().toLowerCase())) errors.push(t("products.variant_error.sku_twice", "Size {n}: SKU {sku} is used twice", { n, sku: v.sku }));
    skus.add(v.sku.trim().toLowerCase());
    if (!v.name.trim()) errors.push(t("products.variant_error.name_required", "Size {n}: name is required", { n }));
    if (!MONEY.test(v.size_value.trim())) errors.push(t("products.variant_error.size_number", "Size {n}: size must be a number", { n }));
    if (!MONEY.test(v.price.trim())) errors.push(t("products.variant_error.price_number", "Size {n}: price must be a number like 120 or 120.50", { n }));
    if (v.compare_at_price.trim() && !MONEY.test(v.compare_at_price.trim())) errors.push(t("products.variant_error.compare_number", "Size {n}: compare-at price must be a number", { n }));
    if (v.purchase_price.trim() && !MONEY.test(v.purchase_price.trim())) errors.push(t("products.variant_error.purchase_number", "Size {n}: purchase price must be a number", { n }));
    if (!/^\d+$/.test(v.stock.trim())) errors.push(t("products.variant_error.stock_whole", "Size {n}: stock must be a whole number", { n }));
    if (!/^\d+$/.test(v.low_stock_threshold.trim())) errors.push(t("products.variant_error.alert_whole", "Size {n}: low-stock alert must be a whole number", { n }));
  });
  return errors;
}

function toVariantInputs(rows: VariantDraft[]): VariantInput[] {
  return rows.map((v, index) => {
    const stock = Number(v.stock);
    const threshold = Number(v.low_stock_threshold);
    const input: VariantInput = {
      ...(v.id ? { id: v.id } : {}),
      sku: v.sku.trim(),
      name: v.name.trim(),
      size_value: v.size_value.trim(),
      size_unit: v.size_unit,
      price: v.price.trim(),
      purchase_price: v.purchase_price.trim() || "0",
      is_active: v.is_active,
      display_order: index,
    };
    // A blank compare-at price on an existing size clears it.
    if (v.compare_at_price.trim()) input.compare_at_price = v.compare_at_price.trim();
    else if (v.id) (input as unknown as { compare_at_price: null }).compare_at_price = null;
    if (!v.original || v.original.stock !== stock) input.stock = stock;
    if (!v.original || v.original.low_stock_threshold !== threshold) input.low_stock_threshold = threshold;
    return input;
  });
}

const imageErrors = (rows: ImageDraft[], t: TFunction) =>
  rows.flatMap((img, i) => (isImageUrl(img.image_url) ? [] : [t("products.image_error.url", "Image {n}: enter an https:// URL or a site path such as /images/Perfume/1.webp", { n: i + 1 })]));

const toImageInputs = (rows: ImageDraft[]): ImageInput[] =>
  rows.map((img, index) => ({
    image_url: img.image_url.trim(),
    cloudinary_public_id: img.cloudinary_public_id,
    alt_text: img.alt_text.trim() || undefined,
    is_primary: img.is_primary,
    display_order: index,
  }));

// ------------------------------------------------------------------ editors

function VariantsEditor({ rows, onChange, modelNo }: { rows: VariantDraft[]; onChange: (rows: VariantDraft[]) => void; modelNo: string }) {
  const t = useAdminT();
  const headers = [
    t("products.variant.sku", "SKU"),
    t("common.name", "Name"),
    t("products.variant.size", "Size"),
    t("products.variant.unit", "Unit"),
    t("products.col.price", "Price"),
    t("products.variant.compare_at", "Compare at"),
    t("products.variant.cost", "Cost"),
    t("products.col.stock", "Stock"),
    t("products.variant.alert_at", "Alert at"),
    t("common.active", "Active"),
    "",
  ];
  const set = (key: string, patch: Partial<VariantDraft>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const cell = "h-9 w-full rounded-md border border-[#D9CFBC] bg-white px-2 text-[13px] outline-none focus:border-[#B08D57]";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1080px] text-[13px]">
        <thead>
          <tr className="bg-[#FBF8F2] text-start text-[10px] uppercase tracking-[0.14em] text-[#5E5A52]">
            {headers.map((h, i) => (
              <th key={i} scope="col" className="px-2 py-2 font-medium first:ps-5">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((v, i) => (
            <tr key={v.key} className={`border-t border-[#F1EBDF] ${v.is_active ? "" : "bg-[#FAF8F4] text-[#8F8676]"}`}>
              <td className="py-2 ps-5 pe-2"><input aria-label={t("products.variant.aria_sku", "SKU {n}", { n: i + 1 })} value={v.sku} onChange={(e) => set(v.key, { sku: e.target.value.toUpperCase() })} className={`${cell} w-36`} /></td>
              <td className="px-2"><input aria-label={t("products.variant.aria_name", "Name {n}", { n: i + 1 })} value={v.name} onChange={(e) => set(v.key, { name: e.target.value })} className={`${cell} w-24`} /></td>
              <td className="px-2"><input aria-label={t("products.variant.aria_size", "Size {n}", { n: i + 1 })} inputMode="decimal" value={v.size_value} onChange={(e) => set(v.key, { size_value: e.target.value })} className={`${cell} w-16`} /></td>
              <td className="px-2">
                <Select size="sm" className="w-20" aria-label={t("products.variant.aria_unit", "Unit {n}", { n: i + 1 })} value={v.size_unit} onChange={(u) => u && set(v.key, { size_unit: u })} options={[...new Set([...SIZE_UNITS, v.size_unit])].map((u) => ({ value: u, label: u }))} />
              </td>
              <td className="px-2"><input aria-label={t("products.variant.aria_price", "Price {n}", { n: i + 1 })} inputMode="decimal" value={v.price} onChange={(e) => set(v.key, { price: e.target.value })} placeholder="0.00" className={`${cell} w-24`} /></td>
              <td className="px-2"><input aria-label={t("products.variant.aria_compare", "Compare-at price {n}", { n: i + 1 })} inputMode="decimal" value={v.compare_at_price} onChange={(e) => set(v.key, { compare_at_price: e.target.value })} placeholder="—" className={`${cell} w-24`} /></td>
              <td className="px-2"><input aria-label={t("products.variant.aria_purchase", "Purchase price {n}", { n: i + 1 })} inputMode="decimal" value={v.purchase_price} onChange={(e) => set(v.key, { purchase_price: e.target.value })} placeholder="—" className={`${cell} w-20`} /></td>
              <td className="px-2"><input aria-label={t("products.variant.aria_stock", "Stock {n}", { n: i + 1 })} inputMode="numeric" value={v.stock} onChange={(e) => set(v.key, { stock: e.target.value })} className={`${cell} w-16`} /></td>
              <td className="px-2"><input aria-label={t("products.variant.aria_alert", "Low-stock alert {n}", { n: i + 1 })} inputMode="numeric" value={v.low_stock_threshold} onChange={(e) => set(v.key, { low_stock_threshold: e.target.value })} className={`${cell} w-14`} /></td>
              <td className="px-2 text-center"><input type="checkbox" aria-label={t("products.variant.aria_active", "Active {n}", { n: i + 1 })} checked={v.is_active} onChange={(e) => set(v.key, { is_active: e.target.checked })} className="h-4 w-4 accent-[#0B0B0B]" /></td>
              <td className="px-2 pe-5 text-end">
                {v.id ? null : (
                  <button type="button" onClick={() => onChange(rows.filter((r) => r.key !== v.key))} className="min-h-9 rounded-lg px-2 text-xs text-[#A3271B] hover:bg-[#FDF3F2]">
                    {t("common.remove", "Remove")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <Button variant="secondary" onClick={() => onChange([...rows, emptyVariant(modelNo ? `${modelNo}-${rows.length + 1}` : "")])}>
          {t("products.add_size", "+ Add size")}
        </Button>
        <p className="text-xs text-[#8F8676]">{t("products.sizes_note", "Saved sizes can’t be removed (orders reference them) — untick Active to hide one. Editing stock here overwrites the count; use Inventory to record restocks.")}</p>
      </div>
    </div>
  );
}

function ImagesEditor({ rows, onChange }: { rows: ImageDraft[]; onChange: (rows: ImageDraft[]) => void }) {
  const t = useAdminT();
  const set = (key: string, patch: Partial<ImageDraft>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (index: number, delta: number) => {
    const next = [...rows];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };
  return (
    <div>
      {rows.length ? (
        <ul>
          {rows.map((img, i) => {
            const invalid = img.image_url.trim() !== "" && !isImageUrl(img.image_url);
            return (
              <li key={img.key} className="flex flex-wrap items-start gap-4 border-t border-[#F1EBDF] px-5 py-4 first:border-0">
                <div className="grid min-w-[240px] flex-1 gap-3 sm:grid-cols-2">
                  <ImageUploadField
                    className="sm:col-span-2"
                    variant="compact"
                    value={img.image_url}
                    invalid={invalid}
                    placeholder={t("products.image_url_placeholder", "/images/Perfume/1.webp or https://…")}
                    onChange={(url, uploaded) => set(img.key, { image_url: url, cloudinary_public_id: uploaded.publicId ?? "" })}
                  />
                  <label className="text-sm">
                    <span className="sr-only">{t("products.alt_text_n", "Alt text {n}", { n: i + 1 })}</span>
                    <input value={img.alt_text} onChange={(e) => set(img.key, { alt_text: e.target.value })} placeholder={t("products.alt_text_placeholder", "Alt text (describe the image)")} className={inputClass} />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="primary-image" checked={img.is_primary} onChange={() => onChange(rows.map((r) => ({ ...r, is_primary: r.key === img.key })))} className="h-4 w-4 accent-[#0B0B0B]" />
                    {t("products.primary_image", "Primary image")}
                  </label>
                </div>
                <div className="flex items-center gap-1">
                  <span className="me-1 text-xs text-[#8F8676]">#{i + 1}</span>
                  <button type="button" aria-label={t("products.move_image_up", "Move image {n} up", { n: i + 1 })} disabled={i === 0} onClick={() => move(i, -1)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#D9CFBC] disabled:opacity-30">↑</button>
                  <button type="button" aria-label={t("products.move_image_down", "Move image {n} down", { n: i + 1 })} disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#D9CFBC] disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => onChange(rows.filter((r) => r.key !== img.key))} className="min-h-9 rounded-lg px-2 text-xs text-[#A3271B] hover:bg-[#FDF3F2]">{t("common.remove", "Remove")}</button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 py-6 text-sm text-[#8F8676]">{t("products.no_images", "No images yet. The first image is used on product cards unless another is marked primary.")}</p>
      )}
      <div className="grid gap-3 border-t border-[#F1EBDF] px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <ImageUploadField
          value=""
          allowUrl={false}
          onChange={(url, uploaded) => url && onChange([...rows, { key: nextKey(), image_url: url, alt_text: "", is_primary: rows.length === 0, cloudinary_public_id: uploaded.publicId ?? "" }])}
        />
        <Button variant="secondary" onClick={() => onChange([...rows, { key: nextKey(), image_url: "", alt_text: "", is_primary: rows.length === 0, cloudinary_public_id: "" }])}>
          {t("products.add_by_url", "+ Add by URL")}
        </Button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ form

interface Draft {
  model_no: string;
  name: string;
  slug: string;
  description: string;
  detailed_description: string;
  product_detail_html: string;
  seo_url: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string[];
  google_shopping_description: string;
  brand_id: string;
  category_id: string;
  tag: string;
  notes: string[];
  scent_options: string[];
  is_best_seller: boolean;
  is_featured: boolean;
  is_active: boolean;
  parent_product_id: string;
  collection_ids: string[];
}

const draftFrom = (p: CmsProductDetail | null): Draft => ({
  model_no: p?.model_no ?? "",
  name: p?.name ?? "",
  slug: p?.slug ?? "",
  description: p?.description ?? "",
  detailed_description: p?.detailed_description ?? "",
  product_detail_html: p?.product_detail_html ?? "",
  seo_url: p?.seo_url ?? "",
  seo_title: p?.seo_title ?? "",
  seo_description: p?.seo_description ?? "",
  seo_keywords: p?.seo_keywords ?? [],
  google_shopping_description: p?.google_shopping_description ?? "",
  brand_id: p?.brand_id ?? "",
  category_id: p?.category_id ?? "",
  tag: p?.tag ?? "",
  notes: p?.notes ?? [],
  scent_options: p?.scent_options ?? [],
  is_best_seller: p?.is_best_seller ?? false,
  is_featured: p?.is_featured ?? false,
  is_active: p?.is_active ?? true,
  parent_product_id: p?.parent_product_id ?? "",
  collection_ids: p?.collection_ids ?? [],
});

/** Text fields sent as-is on create (blank → omitted) and as "" on update so they can be cleared. */
const TEXT_FIELDS = ["detailed_description", "product_detail_html", "seo_url", "seo_title", "seo_description", "google_shopping_description", "tag"] as const;

/** Create (product = null) or edit a product: details, sizes & prices, images. */
export default function ProductForm({ product }: { product: CmsProductDetail | null }) {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const can = useCan("PRODUCTS");
  const brands = useAppSelector(selectBrandLookup);
  const categories = useAppSelector(selectCategoryLookup);
  const collections = useAppSelector(selectCollectionLookup);
  const allProducts = useAppSelector(selectCmsProductLookup);
  const isCreating = useAppSelector(selectCmsProductIsCreating);
  const isUpdating = useAppSelector(selectCmsProductIsUpdating);
  const isSavingVariants = useAppSelector(selectCmsProductIsSavingVariants);
  const isSavingImages = useAppSelector(selectCmsProductIsSavingImages);
  const apiError = useAppSelector(selectCmsProductUpdateError);

  const isNew = !product;
  const editable = isNew ? can.create : can.update;
  const [draft, setDraft] = useState<Draft>(() => draftFrom(product));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [variants, setVariants] = useState<VariantDraft[]>(() => variantsFrom(product));
  const [images, setImages] = useState<ImageDraft[]>(() => imagesFrom(product));
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(fetchBrandLookup());
    void dispatch(fetchCategoryLookup());
    void dispatch(fetchCollectionLookup());
    void dispatch(fetchProductLookup());
  }, [dispatch]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const parentOptions = useMemo(
    () => allProducts.filter((p) => p.id !== product?.id && !p.parent_product_id).map((p) => ({ value: p.id, label: `${p.name} · ${p.model_no}` })),
    [allProducts, product?.id],
  );

  function validateDetails() {
    if (!draft.model_no.trim() || !draft.name.trim() || !draft.description.trim()) return t("products.error.required", "Model no, name and short description are required.");
    if (!draft.brand_id || !draft.category_id) return t("products.error.brand_category", "Choose a brand and a category.");
    if (draft.slug && slugify(draft.slug) !== draft.slug) return t("products.error.slug", "Slug may contain only lowercase letters, digits and dashes.");
    return null;
  }

  function flash(message: string) {
    setNotice(message);
    setTimeout(() => setNotice((n) => (n === message ? null : n)), 4000);
  }

  async function saveDetails() {
    setLocalError(null);
    const problem = validateDetails();
    if (problem) return setLocalError(problem);

    const base = {
      model_no: draft.model_no.trim(),
      name: draft.name.trim(),
      description: draft.description.trim(),
      brand_id: draft.brand_id,
      category_id: draft.category_id,
      notes: draft.notes,
      scent_options: draft.scent_options,
      seo_keywords: draft.seo_keywords,
      is_best_seller: draft.is_best_seller,
      is_featured: draft.is_featured,
      is_active: draft.is_active,
      collection_ids: draft.collection_ids,
      parent_product_id: draft.parent_product_id || null,
    } satisfies Partial<ProductInput>;

    if (isNew) {
      const vErrors = variantErrors(variants, t);
      const iErrors = imageErrors(images, t);
      if (vErrors.length || iErrors.length) return setLocalError([...vErrors, ...iErrors].join(" · "));
      const input: ProductInput = { ...base, slug: blankToUndefined(draft.slug), parent_product_id: draft.parent_product_id || undefined };
      for (const key of TEXT_FIELDS) if (draft[key].trim()) input[key] = draft[key].trim();
      if (variants.length) input.variants = toVariantInputs(variants);
      if (images.length) input.images = toImageInputs(images);
      const result = await dispatch(createCmsProduct(input));
      if (createCmsProduct.fulfilled.match(result)) router.replace(`/admin/products/${result.payload.data.id}`);
      return;
    }

    const input: Partial<ProductInput> = { ...base, ...(draft.slug.trim() ? { slug: draft.slug.trim() } : {}) };
    for (const key of TEXT_FIELDS) input[key] = draft[key].trim();
    const result = await dispatch(updateCmsProduct({ id: product.id, input }));
    if (updateCmsProduct.fulfilled.match(result)) flash(t("products.saved_details", "Details saved."));
  }

  async function saveVariants() {
    if (!product) return;
    setLocalError(null);
    const errors = variantErrors(variants, t);
    if (errors.length) return setLocalError(errors.join(" · "));
    const result = await dispatch(saveProductVariants({ id: product.id, variants: toVariantInputs(variants) }));
    if (saveProductVariants.fulfilled.match(result)) {
      setVariants(variantsFrom(result.payload.data));
      flash(t("products.saved_sizes", "Sizes & prices saved."));
    }
  }

  async function saveImages() {
    if (!product) return;
    setLocalError(null);
    const errors = imageErrors(images, t);
    if (errors.length) return setLocalError(errors.join(" · "));
    const result = await dispatch(saveProductImages({ id: product.id, images: toImageInputs(images) }));
    if (saveProductImages.fulfilled.match(result)) {
      setImages(imagesFrom(result.payload.data));
      flash(t("products.saved_images", "Images saved."));
    }
  }

  async function remove() {
    if (!product) return;
    const result = await dispatch(deleteCmsProduct(product.id));
    if (deleteCmsProduct.fulfilled.match(result)) router.replace("/admin/products");
  }

  const error = localError ?? apiError;
  const brandOptions = brands.map((b) => ({ value: b.id, label: b.name }));
  const categoryOptions = categoryTree(categories);

  return (
    <>
      <PageHeader
        eyebrow={isNew ? t("products.eyebrow_new", "Catalog · new product") : t("products.eyebrow_edit", "Catalog · {model}", { model: product.model_no })}
        title={isNew ? t("products.new_title", "New product") : product.name}
        crumb={isNew ? t("products.new_title", "New product") : product.name}
        description={isNew ? t("products.new_description", "Add the details, at least one size with a price, and images. You can edit everything later.") : undefined}
        actions={
          <>
            <Button variant="ghost" href="/admin/products"><span className="inline-block rtl:-scale-x-100" aria-hidden="true">←</span> {t("products.all_products", "All products")}</Button>
            {!isNew ? (
              <Link href={`/products/${product.slug}`} target="_blank" className="text-sm text-[#8A6A35] hover:underline">
                {t("products.view_storefront", "View on storefront")} <span aria-hidden="true">↗</span>
              </Link>
            ) : null}
            {!isNew && can.delete ? <ConfirmButton onConfirm={remove} /> : null}
          </>
        }
      />
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
      {notice ? <div className="mb-4"><Alert tone="green">{notice}</Alert></div> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title={t("products.card.details", "Details")} />
            <div className="space-y-6 p-5">
              <FormGrid>
                <TextField
                  label={t("common.name", "Name")}
                  required
                  value={draft.name}
                  onChange={(v) => setDraft((d) => ({ ...d, name: v, slug: slugTouched ? d.slug : slugify(v) }))}
                />
                <TextField label={t("products.model_no", "Model no")} required value={draft.model_no} onChange={(v) => set("model_no", v.toUpperCase())} placeholder="SCT-030" />
                <TextField label={t("common.slug", "Slug")} value={draft.slug} onChange={(v) => (setSlugTouched(true), set("slug", v))} hint={t("products.slug_hint", "Storefront URL: {url}", { url: `/products/${draft.slug || "…"}` })} />
                <TextField label={t("products.col.tag", "Tag")} value={draft.tag} onChange={(v) => set("tag", v)} placeholder={t("products.tag_placeholder", "NEW, HOT, LIMITED…")} maxLength={50} />
                <SelectField label={t("products.brand", "Brand")} required value={draft.brand_id} onChange={(v) => set("brand_id", v)} options={brandOptions} placeholder={t("products.choose_brand", "Choose a brand…")} />
                <SelectField label={t("products.category", "Category")} required value={draft.category_id} onChange={(v) => set("category_id", v)} options={categoryOptions} placeholder={t("products.choose_category", "Choose a category…")} />
              </FormGrid>
              <TextArea label={t("products.short_description", "Short description")} required rows={3} value={draft.description} onChange={(v) => set("description", v)} hint={t("products.short_description_hint", "Shown on product cards and under the product name.")} />
              <TextArea label={t("products.detailed_description", "Detailed description")} rows={6} value={draft.detailed_description} onChange={(v) => set("detailed_description", v)} />
              <TextArea label={t("products.detail_html", "Product detail HTML (optional)")} rows={4} mono value={draft.product_detail_html} onChange={(v) => set("product_detail_html", v)} />
              <FormGrid>
                <ChipsInput label={t("products.notes", "Notes")} values={draft.notes} onChange={(v) => set("notes", v)} placeholder={t("products.notes_placeholder", "Oud, Bergamot…")} hint={t("products.notes_hint", "Press Enter or comma after each note.")} />
                <ChipsInput label={t("products.scent_options", "Scent options")} values={draft.scent_options} onChange={(v) => set("scent_options", v)} placeholder={t("products.scent_options_placeholder", "Intense, Fresh…")} />
              </FormGrid>
            </div>
          </Card>

          <Card>
            <CardHeader title={t("products.card.seo", "Search engines")} />
            <div className="space-y-4 p-5">
              <FormGrid>
                <TextField label={t("products.seo_title", "SEO title")} value={draft.seo_title} onChange={(v) => set("seo_title", v)} hint={t("products.chars_recommended", "{count}/{max} recommended", { count: draft.seo_title.length, max: 60 })} />
                <TextField label={t("products.seo_url", "SEO URL")} value={draft.seo_url} onChange={(v) => set("seo_url", v)} placeholder="noir-mystique-eau-de-parfum" />
              </FormGrid>
              <TextArea label={t("products.seo_description", "SEO description")} rows={2} value={draft.seo_description} onChange={(v) => set("seo_description", v)} hint={t("products.chars_recommended", "{count}/{max} recommended", { count: draft.seo_description.length, max: 160 })} />
              <ChipsInput label={t("products.seo_keywords", "SEO keywords")} values={draft.seo_keywords} onChange={(v) => set("seo_keywords", v)} />
              <TextArea label={t("products.google_shopping", "Google Shopping description")} rows={2} value={draft.google_shopping_description} onChange={(v) => set("google_shopping_description", v)} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("products.card.sizes", "Sizes & prices ({count} active)", { count: variants.filter((v) => v.is_active).length })}
              action={!isNew && can.update ? <Button onClick={saveVariants} disabled={isSavingVariants}>{isSavingVariants ? t("common.saving", "Saving…") : t("products.save_sizes", "Save sizes")}</Button> : null}
            />
            <VariantsEditor rows={variants} onChange={setVariants} modelNo={draft.model_no} />
          </Card>

          <Card>
            <CardHeader
              title={t("products.card.images", "Images ({count})", { count: images.length })}
              action={!isNew && can.update ? <Button onClick={saveImages} disabled={isSavingImages}>{isSavingImages ? t("common.saving", "Saving…") : t("products.save_images", "Save images")}</Button> : null}
            />
            <ImagesEditor rows={images} onChange={setImages} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="xl:sticky xl:top-20">
            <CardHeader title={t("products.card.publish", "Publish")} />
            <div className="space-y-3 p-5">
              <CheckField label={t("common.active", "Active")} hint={t("products.active_hint", "Visible and purchasable on the storefront.")} checked={draft.is_active} onChange={(v) => set("is_active", v)} />
              <CheckField label={t("products.col.best_seller", "Best seller")} hint={t("products.best_seller_hint", "Shown in the Best Sellers section.")} checked={draft.is_best_seller} onChange={(v) => set("is_best_seller", v)} />
              <CheckField label={t("products.featured", "Featured")} hint={t("products.featured_hint", "Eligible for featured placements.")} checked={draft.is_featured} onChange={(v) => set("is_featured", v)} />
              <SelectField
                label={t("products.parent_product", "Parent product")}
                value={draft.parent_product_id}
                onChange={(v) => set("parent_product_id", v)}
                options={parentOptions}
                placeholder={t("products.parent_none", "None (standalone product)")}
                hint={t("products.parent_hint", "Set when this is a scent variation of another product.")}
              />
              <MultiSelectField
                label={t("products.collections", "Collections")}
                options={collections.map((c) => ({ value: c.id, label: c.name }))}
                value={draft.collection_ids}
                onChange={(v) => set("collection_ids", v)}
                placeholder={t("products.no_collection", "Not in any collection")}
              />
              {!isNew ? (
                <dl className="grid grid-cols-2 gap-2 rounded-lg bg-[#FBF8F2] p-3 text-xs text-[#5E5A52]">
                  <dt>{t("products.col.price", "Price")}</dt>
                  <dd className="text-end text-[#0B0B0B]">{product.min_price === product.max_price ? formatMoney(product.min_price) : `${formatMoney(product.min_price)} – ${formatMoney(product.max_price)}`}</dd>
                  <dt>{t("products.col.stock", "Stock")}</dt>
                  <dd className="text-end"><Badge tone={(product.total_stock ?? 0) <= 5 ? "amber" : "neutral"}>{product.total_stock ?? 0}</Badge></dd>
                </dl>
              ) : null}
              {editable ? (
                <Button className="w-full" onClick={saveDetails} disabled={isCreating || isUpdating}>
                  {isCreating ? t("products.creating", "Creating…") : isUpdating ? t("common.saving", "Saving…") : isNew ? t("products.create_button", "Create product") : t("products.save_details", "Save details")}
                </Button>
              ) : (
                <p className="text-xs text-[#8F8676]">{t("products.view_only", "You can view this product but not change it.")}</p>
              )}
              {!isNew ? <p className="text-xs text-[#8F8676]">{t("products.saved_separately", "Details, sizes and images are saved separately.")}</p> : null}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
