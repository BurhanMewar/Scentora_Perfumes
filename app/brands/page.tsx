"use client";

import Link from "next/link";
import { useEffect } from "react";
import { fetchBrands, selectBrands, selectCatalog } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageTitle, Skeleton, sf } from "@/components/store/ui";

export default function BrandsPage() {
  const dispatch = useAppDispatch();
  const brands = useAppSelector(selectBrands);
  const { isBrandsLoading } = useAppSelector(selectCatalog);

  useEffect(() => {
    void dispatch(fetchBrands());
  }, [dispatch]);

  return (
    <main className={sf.container}>
      <StoreBreadcrumbs items={[{ label: "Brands" }]} className="pt-5" />
      <PageTitle center eyebrow="Our houses" title="Brands" description="The perfume houses we carry, each chosen for craft and character." className="py-10 sm:py-12" />
      {isBrandsLoading && !brands.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="aspect-square max-h-[260px]" />
          ))}
        </div>
      ) : brands.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {brands.map((b) => (
            <Link
              key={b.id}
              href={`/brands/${b.slug}`}
              className="group sf-glass flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[24px] p-5 text-center transition duration-300 hover:-translate-y-1 hover:bg-white/80 sm:min-h-[240px] sm:p-8"
            >
              {b.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.logo_url} alt="" width={160} height={48} className="h-10 w-auto max-w-[70%] object-contain sm:h-12" />
              ) : (
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#F6EEDD] font-display text-[22px] text-[#7A5A28]" aria-hidden="true">
                  {b.name.charAt(0)}
                </span>
              )}
              <span className="font-display text-[18px] uppercase tracking-[0.14em] sm:text-[22px]">{b.name}</span>
              {b.description ? <span className="line-clamp-2 hidden max-w-xs text-[13px] text-[#5E5A52] sm:block">{b.description}</span> : null}
              <span className="rounded-full bg-[#F6EEDD] px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#7A5A28] transition group-hover:bg-[#B08D57] group-hover:text-white">
                {b.product_count} fragrances
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="sf-glass rounded-[28px]">
          <EmptyState title="No brands yet" body="Our houses will appear here soon." />
        </div>
      )}
    </main>
  );
}
