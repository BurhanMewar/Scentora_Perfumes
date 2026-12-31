"use client";

import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import Toggle from "@/components/admin/Toggle";
import { useAdminT } from "@/components/admin/i18n";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Alert, Badge, Button, ListScreen, TableCard, DataTable, PageHeader, SearchInput, formatMoney, type Column } from "@/components/admin/ui";
import {
  deleteCmsProduct,
  fetchCmsProducts,
  fetchMoreCmsProducts,
  selectCmsProductError,
  selectCmsProductMeta,
  selectCmsProducts,
  selectCmsProductsIsLoading,
  selectCmsProductUpdateError,
  updateCmsProduct,
} from "@/slice/CmsProductSlice";
import { addBestSeller, removeBestSeller } from "@/slice/BestSellerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsProduct, CmsProductQuery } from "@/types/models";

export default function ProductsPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectCmsProducts);
  const meta = useAppSelector(selectCmsProductMeta);
  const isLoading = useAppSelector(selectCmsProductsIsLoading);
  const listError = useAppSelector(selectCmsProductError);
  const updateError = useAppSelector(selectCmsProductUpdateError);
  const error = listError ?? updateError;
  const can = useCan("PRODUCTS");
  const canCurate = useCan("BEST_SELLERS").update;
  const { search, setSearch, reload, scroll } = useListPage<CmsProductQuery>((q) => fetchCmsProducts(q), { more: fetchMoreCmsProducts, meta });

  async function toggleBestSeller(row: CmsProduct, next: boolean) {
    await (next ? dispatch(addBestSeller(row.id)) : dispatch(removeBestSeller(row.id)));
    reload();
  }

  const columns: Column<CmsProduct>[] = [
    {
      key: "product",
      header: t("products.col.product", "Product"),
      render: (p) => (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image_url ? <img src={p.image_url} alt="" className="h-12 w-10 rounded object-cover" /> : <span className="h-12 w-10 rounded bg-[#F3EDE1]" />}
          <div>
            <Link href={`/admin/products/${p.id}`} className="font-medium hover:text-[#8A6A35] hover:underline">
              {p.name}
            </Link>
            <p className="text-xs text-[#8F8676]">
              {p.model_no}
              {p.parent_product_id ? ` · ${t("products.scent_variation", "scent variation")}` : ""}
            </p>
          </div>
        </div>
      ),
    },
    { key: "brand", header: t("products.col.brand_category", "Brand / category"), render: (p) => <span className="text-[#4A443B]">{p.brand_name} · {p.category_name}</span> },
    {
      key: "price",
      header: t("products.col.price", "Price"),
      render: (p) => (p.min_price === p.max_price ? formatMoney(p.min_price) : `${formatMoney(p.min_price)} – ${formatMoney(p.max_price)}`),
    },
    {
      key: "stock",
      header: t("products.col.stock", "Stock"),
      render: (p) => <Badge tone={(p.total_stock ?? 0) <= 5 ? "amber" : "neutral"}>{p.total_stock ?? 0}</Badge>,
    },
    { key: "tag", header: t("products.col.tag", "Tag"), render: (p) => (p.tag ? <Badge tone="gold">{p.tag}</Badge> : "—") },
    {
      key: "best",
      header: t("products.col.best_seller", "Best seller"),
      render: (p) => (
        <Toggle label={t("products.best_seller_toggle", "Best seller: {name}", { name: p.name })} checked={p.is_best_seller} disabled={!canCurate} onChange={(next) => toggleBestSeller(p, next)} />
      ),
    },
    {
      key: "active",
      header: t("common.active", "Active"),
      render: (p) => (
        <Toggle
          label={t("common.active_toggle", "Active: {name}", { name: p.name })}
          checked={p.is_active}
          disabled={!can.update}
          onChange={(next) => dispatch(updateCmsProduct({ id: p.id, input: { is_active: next } }))}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-end whitespace-nowrap",
      render: (p) => (
        <span className="inline-flex items-center gap-1">
          <Link href={`/admin/products/${p.id}`} className="inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-medium text-[#8A6A35] hover:bg-[#F6EEDD]">
            {can.update ? t("common.edit", "Edit") : t("common.view", "View")}
          </Link>
          {can.delete ? <ConfirmButton onConfirm={() => dispatch(deleteCmsProduct(p.id))} /> : null}
        </span>
      ),
    },
  ];

  return (
    <ListScreen>
      <PageHeader
        eyebrow={t("nav.task.catalog", "Catalog")}
        title={t("products.title", "Products")}
        description={t("products.description", "Every fragrance, its price, stock and visibility on the storefront.")}
        actions={can.create ? <Button href="/admin/products/new">{t("products.new_button", "+ New product")}</Button> : null}
      />
      {error ? <div className="mb-4 shrink-0"><Alert>{error}</Alert></div> : null}
      <TableCard>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#ECE4D4] px-5 py-4">
          <SearchInput value={search} onChange={setSearch} placeholder={t("products.search_placeholder", "Search name, model no…")} />
          <span className="text-xs text-[#8F8676]">{t("products.delete_note", "Products with orders or reviews can be deactivated but not deleted.")}</span>
        </div>
        <DataTable rows={rows} columns={columns} isLoading={isLoading} empty={t("products.empty", "No products found")} scroll={scroll} />
      </TableCard>
    </ListScreen>
  );
}
