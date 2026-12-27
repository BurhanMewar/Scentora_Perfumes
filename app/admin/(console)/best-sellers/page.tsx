"use client";

import ListPage from "@/components/admin/ListPage";
import { useCan } from "@/components/admin/useCan";
import { useListPage } from "@/components/admin/useListPage";
import { Button, formatMoney, type Column } from "@/components/admin/ui";
import { fetchBestSellerProducts, fetchMoreBestSellerProducts, removeBestSeller, selectBestSellerError, selectBestSellerIsLoading, selectBestSellerMeta, selectBestSellerPendingId, selectBestSellerProducts } from "@/slice/BestSellerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { CmsProduct, CmsProductQuery } from "@/types/models";

export default function BestSellersPage() {
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectBestSellerProducts);
  const meta = useAppSelector(selectBestSellerMeta);
  const isLoading = useAppSelector(selectBestSellerIsLoading);
  const error = useAppSelector(selectBestSellerError);
  const pending = useAppSelector(selectBestSellerPendingId);
  const can = useCan("BEST_SELLERS");

  const { search, setSearch, scroll } = useListPage<CmsProductQuery>((q) => fetchBestSellerProducts(q), { more: fetchMoreBestSellerProducts, meta });

  const columns: Column<CmsProduct>[] = [
    {
      key: "p",
      header: "Product",
      render: (p) => (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image_url ? <img src={p.image_url} alt="" className="h-12 w-10 rounded object-cover" /> : null}
          <span className="font-medium">{p.name}</span>
        </div>
      ),
    },
    { key: "cat", header: "Category", render: (p) => p.category_name },
    { key: "price", header: "Price", render: (p) => formatMoney(p.min_price) },
    { key: "stock", header: "Stock", render: (p) => p.total_stock },
    {
      key: "x",
      header: "",
      className: "text-right",
      render: (p) => (can.update ? <Button variant="secondary" disabled={pending === p.id} onClick={() => dispatch(removeBestSeller(p.id))}>Remove</Button> : null),
    },
  ];

  return (
    <ListPage
      eyebrow="Catalog"
      title="Best sellers"
      description="Shown on the home page and the Best Sellers page. Add more from Products with the Best seller switch."
      rows={rows}
      columns={columns}
      meta={meta}
      isLoading={isLoading}
      error={error}
      search={search}
      onSearch={setSearch}
      scroll={scroll}
      actions={<Button href="/admin/products" variant="secondary">Choose from products</Button>}
    />
  );
}
