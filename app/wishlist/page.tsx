"use client";

import Link from "next/link";
import ProductCard from "@/components/store/ProductCard";
import { GRID } from "@/components/store/ProductListing";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageTitle, sf } from "@/components/store/ui";
import ScentLoader from "@/components/ui/ScentLoader";
import { selectWishlistIsLoading, selectWishlistItems } from "@/slice/WishlistSlice";
import { useAppSelector } from "@/store/hooks";

export default function WishlistPage() {
  const items = useAppSelector(selectWishlistItems);
  const isLoading = useAppSelector(selectWishlistIsLoading);

  return (
    <>
      <StoreBreadcrumbs items={[{ label: "Wishlist" }]} contained />
      <main className={`${sf.container} pb-14`}>
        <PageTitle
          center
          eyebrow="Saved for later"
          title="Wishlist"
          description={items.length ? `${items.length} ${items.length === 1 ? "fragrance" : "fragrances"}` : undefined}
          className="py-8 sm:py-10"
        />
        {isLoading && !items.length ? (
          <ScentLoader label="Loading your wishlist" />
        ) : items.length ? (
          <div className={GRID}>
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="sf-glass mx-auto max-w-2xl rounded-[28px]">
            <EmptyState
              title="Nothing saved yet"
              body="Tap the heart on any fragrance to keep it here."
              action={
                <Link href="/shop" className={sf.btnPrimary}>
                  Explore fragrances
                </Link>
              }
            />
          </div>
        )}
      </main>
    </>
  );
}
