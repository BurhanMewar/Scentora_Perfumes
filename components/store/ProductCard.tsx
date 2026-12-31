"use client";

import { Heart, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { quickAddToCart, selectQuickAddSlug } from "@/slice/CartSlice";
import { selectIsInWishlist, addToWishlist, removeFromWishlist } from "@/slice/WishlistSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ProductCard as Product } from "@/types/models";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import { useT } from "@/i18n/I18nProvider";
import { useMoney } from "./useMoney";

/**
 * Product tile: rounded image on a light glass card that lifts on hover, a wishlist heart, and a quick
 * "Add to bag" (single-size fragrances; several sizes link to the product to choose).
 */
export default function ProductCard({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const saved = useAppSelector((s) => selectIsInWishlist(s, product.id));
  const adding = useAppSelector(selectQuickAddSlug) === product.slug;
  const href = `/products/${product.slug}`;
  const t = usePageTexts("global");
  const pt = usePageTexts("product");
  const ts = useT("storefront");
  const money = useMoney();
  const multiple = product.variant_count > 1;
  const tag = product.tag ? product.tag.toLowerCase() : product.is_best_seller ? t("product_card_best_seller", ts("product.best_seller", "Best seller")) : "";

  return (
    <article className="group sf-glass relative flex h-full flex-col rounded-[22px] p-2 transition duration-300 hover:-translate-y-1 hover:bg-[rgba(255,253,248,0.78)] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_30px_60px_-30px_rgba(122,90,40,0.55)] sm:p-2.5">
      <div className="relative overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_35%,#FFFFFF,#F4EBDA)]">
        <Link href={href} className="block" tabIndex={-1} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image_url ?? "/images/perfume-bottle.webp"}
            alt={product.image_alt ?? product.name}
            loading="lazy"
            width={400}
            height={500}
            sizes="(min-width: 1536px) 18vw, (min-width: 1280px) 23vw, (min-width: 768px) 31vw, 46vw"
            className="aspect-[4/5] h-auto w-full object-contain p-3 mix-blend-multiply transition duration-700 group-hover:scale-[1.05] sm:p-4"
          />
        </Link>
        {tag ? (
          <span className="absolute start-2.5 top-2.5 rounded-full bg-white/85 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-[#7A5A28] backdrop-blur sm:text-[10px]">
            {tag}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => void (saved ? dispatch(removeFromWishlist(product.id)) : dispatch(addToWishlist(product)))}
          aria-label={
            saved
              ? ts("product.remove_from_wishlist", "Remove {name} from wishlist", { name: product.name })
              : ts("product.save_to_wishlist", "Save {name} to wishlist", { name: product.name })
          }
          aria-pressed={saved}
          className="absolute end-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white/80 text-[#0B0B0B] shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white"
        >
          <Heart size={17} strokeWidth={1.5} className={saved ? "fill-[#B08D57] text-[#B08D57]" : ""} />
        </button>
        {!product.in_stock ? (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-white/85 py-2 text-center text-[10px] uppercase tracking-[0.2em] text-[#A3271B] backdrop-blur">
            {t("product_card_sold_out", ts("product.sold_out", "Sold out"))}
          </span>
        ) : (
          // Quick add: always visible on touch screens, slides up on hover / focus with a mouse.
          <div className="absolute inset-x-2 bottom-2 transition duration-300 [@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:translate-y-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100">
            {multiple ? (
              <Link href={href} className="flex h-11 items-center justify-center gap-2 rounded-full bg-white/90 text-[10px] font-medium uppercase tracking-[0.2em] text-[#0B0B0B] shadow-sm backdrop-blur hover:bg-white">
                {ts("product.choose_size", "Choose size")}
              </Link>
            ) : (
              <button
                type="button"
                disabled={adding}
                onClick={() => void dispatch(quickAddToCart(product.slug))}
                aria-label={ts("product.add_named_to_bag", "{action}: {name}", { action: pt("add_to_bag", ts("product.add_to_bag", "Add to bag")), name: product.name })}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0B0B0B]/90 text-[10px] font-medium uppercase tracking-[0.2em] text-white shadow-sm backdrop-blur hover:bg-[#0B0B0B] disabled:opacity-70"
              >
                <ShoppingBag size={14} strokeWidth={1.6} aria-hidden="true" />
                {adding ? ts("product.adding", "Adding…") : pt("add_to_bag", ts("product.add_to_bag", "Add to bag"))}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-2 pt-3 text-center sm:px-2">
        {product.brand?.name ? <p className="text-[10px] uppercase tracking-[0.24em] text-[#7A5A28]">{product.brand.name}</p> : null}
        <h3 className="mt-1 font-display text-[17px] leading-snug text-[#0B0B0B] sm:text-[19px]">
          <Link href={href} className="hover:text-[#7A5A28]">
            {product.name}
          </Link>
        </h3>
        {product.notes.length ? <p className="mt-1 line-clamp-1 text-[12px] text-[#5E5A52] sm:text-[13px]">{product.notes.slice(0, 3).join(" · ")}</p> : null}
        <p className="mt-auto flex flex-wrap items-baseline justify-center gap-x-2 pt-2 text-[13px] text-[#0B0B0B] sm:text-[14px]">
          {product.compare_at_price ? <span className="whitespace-nowrap text-[12px] text-[#7A7266] line-through sm:text-[13px]">{money(product.compare_at_price)}</span> : null}
          <span className="whitespace-nowrap">
            {multiple ? <span className="me-1 text-[12px] text-[#5E5A52]">{t("product_card_from", ts("product.from", "From"))}</span> : null}
            {money(product.price)}
          </span>
        </p>
      </div>
    </article>
  );
}
