"use client";

import Link from "next/link";
import ProductCard from "@/components/store/ProductCard";
import { GRID } from "@/components/store/ProductListing";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageTitle, sf } from "@/components/store/ui";
import ScentLoader from "@/components/ui/ScentLoader";
import { selectWishlistIsLoading, selectWishlistItems } from "@/slice/WishlistSlice";
import { useAppSelector } from "@/store/hooks";
import { useNumber } from "@/components/store/useMoney";
import { useT } from "@/i18n/I18nProvider";

export default function WishlistPage() {
  const items = useAppSelector(selectWishlistItems);
  const isLoading = useAppSelector(selectWishlistIsLoading);
  const t = useT("storefront");
  const num = useNumber();

  return (
    <>
      <StoreBreadcrumbs items={[{ label: t("header.wishlist", "Wishlist") }]} contained />
      <main className={`${sf.container} pb-14`}>
        <PageTitle
          center
          eyebrow={t("wishlist.eyebrow", "Saved for later")}
          title={t("header.wishlist", "Wishlist")}
          description={
            items.length
              ? items.length === 1
                ? t("wishlist.count_one", "1 fragrance")
                : t("wishlist.count_other", "{count} fragrances", { count: num(items.length) })
              : undefined
          }
          className="py-8 sm:py-10"
        />
        {isLoading && !items.length ? (
          <ScentLoader label={t("wishlist.loading", "Loading your wishlist")} />
        ) : items.length ? (
          <div className={GRID}>
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="sf-glass mx-auto max-w-2xl rounded-[28px]">
            <EmptyState
              title={t("wishlist.empty_title", "Nothing saved yet")}
              body={t("wishlist.empty_body", "Tap the heart on any fragrance to keep it here.")}
              action={
                <Link href="/shop" className={sf.btnPrimary}>
                  {t("wishlist.explore", "Explore fragrances")}
                </Link>
              }
            />
          </div>
        )}
      </main>
    </>
  );
}
