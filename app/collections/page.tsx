"use client";

import Link from "next/link";
import { useEffect } from "react";
import { fetchCollections, selectCatalog, selectCollections } from "@/slice/CatalogSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageTitle, Skeleton, sf } from "@/components/store/ui";

export default function CollectionsPage() {
  const dispatch = useAppDispatch();
  const collections = useAppSelector(selectCollections);
  const { isCollectionsLoading } = useAppSelector(selectCatalog);

  useEffect(() => {
    void dispatch(fetchCollections());
  }, [dispatch]);

  return (
    <main className={sf.container}>
      <StoreBreadcrumbs items={[{ label: "Collections" }]} className="pt-5" />
      <PageTitle center eyebrow="Collections" title="Curated worlds" description="Fragrances gathered by mood and moment." className="py-10 sm:py-12" />
      {isCollectionsLoading && !collections.length ? (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[260px] rounded-[26px] sm:h-[300px]" />
          ))}
        </div>
      ) : collections.length ? (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {collections.map((c) => (
            <Link
              key={c.id}
              href={`/collections/${c.slug}`}
              className="group relative block h-[260px] overflow-hidden rounded-[26px] bg-[#2A2620] shadow-[0_30px_60px_-34px_rgba(122,90,40,0.6)] transition duration-500 hover:-translate-y-1 sm:h-[300px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.image_url ?? c.images[0] ?? "/images/Perfume/12.webp"}
                alt=""
                width={640}
                height={480}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="absolute inset-0 h-full w-full object-cover opacity-85 transition duration-700 group-hover:scale-[1.05]"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/25 bg-[#0B0B0B]/45 px-5 py-4 text-white backdrop-blur-md">
                <p className="font-display text-[22px] leading-tight">{c.name}</p>
                {c.description ? <p className="mt-1 line-clamp-1 text-[13px] text-[#EFE7D8]">{c.description}</p> : null}
                <p className="mt-2 text-[10px] uppercase tracking-[0.26em] text-[#E9D9B6]">{c.product_count} fragrances · Explore →</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="sf-glass rounded-[28px]">
          <EmptyState title="No collections yet" body="New curated worlds are on their way." />
        </div>
      )}
    </main>
  );
}
