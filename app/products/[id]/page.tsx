"use client";

import { Banknote, Heart, RotateCcw, ShoppingBag, Star, Truck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import InfiniteLoader from "@/components/store/InfiniteLoader";
import { Stepper } from "@/components/store/CartDrawer";
import { EmptyState, Notice, PageLoader, Pill, sf } from "@/components/store/ui";
import ScentLoader from "@/components/ui/ScentLoader";
import { useDate, useMoney, useNumber } from "@/components/store/useMoney";
import { useT } from "@/i18n/I18nProvider";
import { selectIsCustomerAuthenticated } from "@/slice/AuthSlice";
import { addToCart, selectCartPendingVariantId, selectCartError } from "@/slice/CartSlice";
import {
  clearProductDetail,
  fetchProduct,
  fetchReviewSummary,
  fetchReviews,
  saveMyReview,
  selectIsSavingReview,
  selectProductDetail,
  selectProductError,
  selectProductReviews,
  selectProductReviewsMeta,
  selectReviewsIsLoading,
  selectReviewError,
  selectReviewSummary,
  selectSelectedVariant,
  selectVariant,
} from "@/slice/ProductDetailSlice";
import { addToWishlist, removeFromWishlist, selectIsInWishlist } from "@/slice/WishlistSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ProductCard as Card, ProductDetail } from "@/types/models";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import ProductDetailsHtml from "@/components/store/ProductDetailsHtml";
import PageSections from "@/components/page-builder/PageSections";
import { usePageLayout, usePageTexts } from "@/components/page-builder/usePageLayout";

const MAX_QTY = 10;

const toCard = (p: ProductDetail): Card => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  tag: p.tag,
  notes: p.notes,
  is_best_seller: p.is_best_seller,
  is_featured: p.is_featured,
  created_at: p.created_at,
  brand: p.brand,
  category: p.category,
  image_url: p.images[0]?.image_url ?? null,
  image_alt: p.images[0]?.alt_text ?? null,
  price: p.variants[0]?.price ?? null,
  compare_at_price: p.variants[0]?.compare_at_price ?? null,
  size_label: p.variants[0]?.name ?? null,
  variant_count: p.variants.length,
  in_stock: p.variants.some((v) => v.in_stock),
});

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const t = useT("storefront");
  return (
    <span className="inline-flex" role="img" aria-label={t("product.rating_out_of_5", "{value} out of 5", { value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} strokeWidth={1.2} className={n <= Math.round(value) ? "fill-[#B08D57] text-[#B08D57]" : "text-[#D9CFBC]"} />
      ))}
    </span>
  );
}

function ReviewForm({ productId }: { productId: string }) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector(selectIsSavingReview);
  const error = useAppSelector(selectReviewError);
  const t = usePageTexts("product");
  const ts = useT("storefront");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = await dispatch(saveMyReview({ productId, input: { rating, title: title || undefined, comment } }));
    if (saveMyReview.fulfilled.match(result)) {
      setDone(true);
      void dispatch(fetchReviewSummary(productId));
    }
  }

  if (done) return <p className="rounded-xl border border-[#CDE9D6] bg-[#F1FAF4] px-4 py-3 text-[13px] text-[#1F6B3A]">{t("review_thanks", "Thank you, your review is published.")}</p>;
  return (
    <form onSubmit={submit} className="sf-glass-strong space-y-4 rounded-[22px] p-5 sm:p-6">
      <p className="sf-dot font-display text-[20px]">{t("review_write", "Write a review")}</p>
      <div className="flex gap-1" role="radiogroup" aria-label={t("review_rating", "Rating")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={ts("product.n_stars", "{count} stars", { count: n })} onClick={() => setRating(n)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#F6EEDD]">
            <Star size={22} strokeWidth={1.2} className={n <= rating ? "fill-[#B08D57] text-[#B08D57]" : "text-[#D9CFBC]"} />
          </button>
        ))}
      </div>
      <label className="sf-label">
        {ts("product.review_title_optional", "Title (optional)")}
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="sf-input" />
      </label>
      <label className="sf-label">
        {ts("product.review_body_label", "Your review (at least 20 characters)")}
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} className="sf-input" />
      </label>
      {error ? <Notice>{error}</Notice> : null}
      <button type="submit" disabled={saving || comment.trim().length < 20} className="sf-btn sf-btn-primary w-full sm:w-auto">
        {saving ? ts("product.publishing", "Publishing…") : t("review_publish", ts("product.publish_review", "Publish review"))}
      </button>
    </form>
  );
}

export default function ProductPage() {
  const { id: slug } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const product = useAppSelector(selectProductDetail);
  const variant = useAppSelector(selectSelectedVariant);
  const error = useAppSelector(selectProductError);
  const reviews = useAppSelector(selectProductReviews);
  const reviewsMeta = useAppSelector(selectProductReviewsMeta);
  const reviewsLoading = useAppSelector(selectReviewsIsLoading);
  const [reviewsFailed, setReviewsFailed] = useState(false);
  const summary = useAppSelector(selectReviewSummary);
  const pendingVariant = useAppSelector(selectCartPendingVariantId);
  const cartError = useAppSelector(selectCartError);
  const signedIn = useAppSelector(selectIsCustomerAuthenticated);
  const saved = useAppSelector((s) => (product ? selectIsInWishlist(s, product.id) : false));
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  // Labels and the sections below the product come from page-builder layout "product".
  const t = usePageTexts("product");
  const layout = usePageLayout("product");
  const ts = useT("storefront");
  const money = useMoney();
  const formatNumber = useNumber();
  const formatDate = useDate();
  const noteLabels = [t("notes_top", ts("product.note_top", "Top")), t("notes_heart", ts("product.note_heart", "Heart")), t("notes_base", ts("product.note_base", "Base"))];

  useEffect(() => {
    void dispatch(fetchProduct(slug));
    return () => void dispatch(clearProductDetail());
  }, [dispatch, slug]);

  useEffect(() => {
    if (!product) return;
    void dispatch(fetchReviews({ productId: product.id, query: { page: 1, limit: 6 } }));
    void dispatch(fetchReviewSummary(product.id));
  }, [dispatch, product]);

  function loadMoreReviews() {
    if (!product || reviewsLoading || !reviewsMeta?.hasNextPage) return;
    setReviewsFailed(false);
    void dispatch(fetchReviews({ productId: product.id, query: { page: reviewsMeta.page + 1, limit: 6 } })).then((r) =>
      setReviewsFailed(r.meta.requestStatus === "rejected"),
    );
  }

  if (error && !product) {
    return (
      <main className={sf.container}>
        <div className="sf-glass mt-8 rounded-[28px]">
          <EmptyState
            title={ts("product.unavailable_title", "This fragrance isn’t available")}
            body={ts("product.unavailable_body", "It may have been retired or renamed.")}
            action={
              <Link href="/shop" className={sf.btnPrimary}>
                {ts("product.back_to_collection", "Back to the collection")}
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  if (!product) return <PageLoader label={ts("product.loading", "Opening the fragrance")} />;

  const images = product.images.length ? product.images : [{ id: "0", image_url: "/images/perfume-bottle.webp", alt_text: product.name } as ProductDetail["images"][number]];
  const current = Math.min(imageIndex, images.length - 1);
  const image = images[current];
  const inStock = Boolean(variant?.in_stock);
  const adding = Boolean(variant && pendingVariant === variant.id);
  const addLabel = !inStock ? t("sold_out", ts("product.sold_out", "Sold out")) : adding ? ts("product.adding", "Adding…") : t("add_to_bag", ts("product.add_to_bag", "Add to bag"));
  const add = () => variant && dispatch(addToCart({ variantId: variant.id, quantity: qty }));
  const toggleWishlist = () => void (saved ? dispatch(removeFromWishlist(product.id)) : dispatch(addToWishlist(toCard(product))));

  return (
    <main className="pb-[88px] lg:pb-0">
      <div className={sf.container}>
        <StoreBreadcrumbs
          className="py-5"
          items={[...(product.category ? [{ label: product.category.name, href: `/shop/${product.category.slug}` }] : []), { label: product.name }]}
        />

        <div className="grid gap-6 pb-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
          {/* gallery */}
          <div className="min-w-0">
            {/* mobile: swipeable scroll-snap carousel with dots */}
            <div className="sf-glass relative overflow-hidden rounded-[26px] p-2 lg:hidden">
              <div
                className="sf-scrollbar-none flex snap-x snap-mandatory overflow-x-auto rounded-[20px]"
                aria-roledescription="carousel"
                aria-label={ts("product.images_label", "{name} images", { name: product.name })}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  // RTL: scrollLeft runs from 0 to negative values.
                  const index = Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth));
                  if (index !== imageIndex) setImageIndex(index);
                }}
              >
                {images.map((img, i) => (
                  <div key={img.id} className="w-full shrink-0 snap-center bg-[radial-gradient(circle_at_50%_40%,#FFFFFF,#F1E6D1)]" aria-roledescription="slide" aria-label={ts("product.slide_of", "{index} of {total}", { index: i + 1, total: images.length })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.image_url}
                      alt={img.alt_text ?? product.name}
                      width={600}
                      height={750}
                      sizes="100vw"
                      loading={i ? "lazy" : "eager"}
                      className="mx-auto h-[min(380px,52vh)] w-full object-contain p-4 mix-blend-multiply"
                    />
                  </div>
                ))}
              </div>
              {images.length > 1 ? (
                <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5" aria-hidden="true">
                  {images.map((img, i) => (
                    <span key={img.id} className={`h-1.5 rounded-full transition-all ${i === current ? "w-5 bg-[#B08D57]" : "w-1.5 bg-[#D9CFBC]"}`} />
                  ))}
                </div>
              ) : null}
              <button
                type="button"
                aria-pressed={saved}
                aria-label={saved ? t("remove_from_wishlist", ts("product.remove_wishlist", "Remove from wishlist")) : t("save_to_wishlist", ts("product.save_wishlist", "Save to wishlist"))}
                onClick={toggleWishlist}
                className="absolute end-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/85 shadow-sm backdrop-blur"
              >
                <Heart size={18} strokeWidth={1.4} className={saved ? "fill-[#B08D57] text-[#B08D57]" : ""} />
              </button>
            </div>

            {/* desktop: main image with thumbnails beside it */}
            <div className={`hidden gap-3 lg:grid ${images.length > 1 ? "grid-cols-[76px_minmax(0,1fr)]" : ""}`}>
              {images.length > 1 ? (
                <div className="flex max-h-[540px] flex-col gap-3 overflow-y-auto sf-scrollbar-none">
                  {images.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setImageIndex(i)}
                      aria-label={ts("product.show_image", "Show image {index}", { index: i + 1 })}
                      aria-pressed={i === current}
                      className={`h-24 w-[76px] shrink-0 overflow-hidden rounded-2xl border bg-white/70 p-1 transition ${i === current ? "border-[#B08D57] shadow-[0_0_0_3px_rgba(176,141,87,0.18)]" : "border-[#EFE5D2] hover:border-[#D9C08A]"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.image_url} alt="" width={76} height={96} className="h-full w-full rounded-xl object-contain mix-blend-multiply" />
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="sf-glass rounded-[28px] p-3">
                <div className="grid h-[min(520px,66vh)] place-items-center overflow-hidden rounded-[22px] bg-[radial-gradient(circle_at_50%_40%,#FFFFFF,#F1E6D1)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.image_url}
                    alt={image.alt_text ?? product.name}
                    width={640}
                    height={800}
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    className="h-full w-full object-contain p-6 mix-blend-multiply"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* details */}
          <div className="sf-glass-strong h-fit rounded-[28px] p-5 sm:p-8 lg:sticky lg:top-[calc(var(--header-h,96px)+16px)]">
            <div className="flex flex-wrap items-center gap-2">
              {product.brand?.name ? <span className="text-[11px] uppercase tracking-[0.3em] text-[#7A5A28]">{product.brand.name}</span> : null}
              {product.tag ? <Pill>{product.tag.toLowerCase()}</Pill> : null}
              {product.is_best_seller ? <Pill tone="amber">{ts("product.best_seller", "Best seller")}</Pill> : null}
            </div>
            <h1 className="sf-dot mt-3 font-display text-[32px] font-normal leading-[1.1] sm:text-[42px]">{product.name}</h1>
            {summary && summary.count ? (
              <a href="#reviews" className="mt-3 inline-flex min-h-9 items-center gap-2 text-[13px] text-[#5E5A52] hover:text-[#0B0B0B]">
                <Stars value={summary.average ?? 0} /> {formatNumber(summary.average ?? 0)} · {ts("product.reviews_count", "{count} reviews", { count: formatNumber(summary.count) })}
              </a>
            ) : null}
            <p className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-[28px] text-[#0B0B0B]">{money(variant?.price)}</span>
              {variant?.compare_at_price ? <span className="text-[15px] text-[#7A7266] line-through">{money(variant.compare_at_price)}</span> : null}
              {variant ? <Pill tone={inStock ? "green" : "red"}>{inStock ? ts("product.in_stock", "In stock") : t("sold_out", ts("product.sold_out", "Sold out"))}</Pill> : null}
            </p>
            <p dir="auto" className="mt-4 text-[15px] leading-relaxed text-[#4A443B]">{product.detailed_description ?? product.description}</p>
            {product.product_detail_html ? (
              <a href="#details" className="mt-2 inline-flex min-h-9 items-center text-[13px] text-[#7A5A28] underline decoration-[#D9C08A] underline-offset-4 hover:text-[#0B0B0B]">
                {t("details_link", ts("product.details_link", "Read the full details"))}
              </a>
            ) : null}

            {product.notes.length ? (
              <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
                {product.notes.slice(0, 3).map((note, i) => (
                  <div key={note} className="rounded-2xl border border-[#EFE5D2] bg-[#FBF5EA]/80 px-2 py-3">
                    <dt className="text-[10px] uppercase tracking-[0.24em] text-[#7A5A28]">{noteLabels[i]}</dt>
                    <dd className="mt-1 font-display text-[16px]">{note}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {product.variants.length > 1 ? (
              <fieldset className="mt-6">
                <legend className="text-[11px] uppercase tracking-[0.24em] text-[#5E5A52]">{t("size_label", ts("product.size", "Size"))}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={variant?.id === v.id}
                      onClick={() => dispatch(selectVariant(v.id))}
                      className={`min-h-11 rounded-full border px-5 text-[13px] transition ${
                        variant?.id === v.id ? "border-[#B08D57] bg-[#F6EEDD] text-[#7A5A28]" : "border-[#E2D6BF] bg-white/70 hover:border-[#B08D57]"
                      } ${v.in_stock ? "" : "opacity-50 line-through"}`}
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : variant ? (
              <p className="mt-6 text-[13px] text-[#5E5A52]">{ts("product.size_value", "Size · {size}", { size: `\u2068${variant.name}\u2069` })}</p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Stepper
                value={qty}
                max={MAX_QTY}
                onChange={setQty}
                labels={{
                  decrease: ts("product.quantity_decrease", "{label}: decrease", { label: t("quantity_label", ts("product.quantity", "Quantity")) }),
                  increase: ts("product.quantity_increase", "{label}: increase", { label: t("quantity_label", ts("product.quantity", "Quantity")) }),
                }}
              />
              <button type="button" disabled={!variant || !inStock || adding} onClick={add} className="sf-btn sf-btn-primary min-w-0 flex-1 sm:min-w-[240px]">
                <ShoppingBag size={15} strokeWidth={1.6} aria-hidden="true" />
                {addLabel}
              </button>
              <button
                type="button"
                aria-pressed={saved}
                aria-label={saved ? t("remove_from_wishlist", ts("product.remove_wishlist", "Remove from wishlist")) : t("save_to_wishlist", ts("product.save_wishlist", "Save to wishlist"))}
                onClick={toggleWishlist}
                className="hidden h-12 w-12 place-items-center rounded-full border border-[#E2D6BF] bg-white/80 transition hover:border-[#B08D57] lg:grid"
              >
                <Heart size={18} strokeWidth={1.4} className={saved ? "fill-[#B08D57] text-[#B08D57]" : ""} />
              </button>
            </div>
            {cartError ? <Notice className="mt-3">{cartError}</Notice> : null}

            <ul className="mt-6 grid gap-2 text-[13px] text-[#4A443B] sm:grid-cols-3">
              {[
                [<Truck key="t" size={15} strokeWidth={1.5} />, t("delivery_note", ts("product.delivery_note", "Complimentary delivery across Kuwait"))],
                [<Banknote key="b" size={15} strokeWidth={1.5} />, t("payment_note", ts("product.payment_note", "Pay cash on delivery"))],
                [<RotateCcw key="r" size={15} strokeWidth={1.5} />, t("returns_note", ts("product.returns_note", "Returns within 15 days of delivery"))],
              ].map(([icon, text], i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-2xl bg-white/60 p-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#F6EEDD] text-[#7A5A28]" aria-hidden="true">
                    {icon}
                  </span>
                  <span className="leading-snug">{text}</span>
                </li>
              ))}
            </ul>

            {product.collections.length ? (
              <p className="mt-5 flex flex-wrap items-center gap-2 text-[12px] text-[#5E5A52]">
                {ts("product.in_collections", "In")}
                {product.collections.map((c) => (
                  <Link key={c.id} href={`/collections/${c.slug}`} className="sf-chip min-h-9 px-3">
                    {c.name}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <ProductDetailsHtml html={product.product_detail_html} title={t("details_heading", ts("product.details", "Details"))} className={`${sf.container} pb-14`} />

      <section id="reviews" className={`${sf.container} scroll-mt-28`}>
        <div className="sf-glass grid gap-8 rounded-[28px] p-5 sm:p-8 lg:grid-cols-[1fr_1.4fr] lg:gap-12 lg:p-10">
          <div>
            <p className="eyebrow">{ts("product.reviews", "Reviews")}</p>
            <h2 className="sf-dot mt-2.5 font-display text-[28px] font-normal sm:text-[32px]">{t("reviews_heading", ts("product.reviews_heading", "What clients say"))}</h2>
            {summary && summary.count ? (
              <div className="mt-6 rounded-2xl bg-white/60 p-5">
                <div className="flex items-end gap-3">
                  <p className="font-display text-[44px] leading-none">{formatNumber(summary.average ?? 0)}</p>
                  <div className="pb-1">
                    <Stars value={summary.average ?? 0} size={16} />
                    <p className="text-[12px] text-[#5E5A52]">{ts("product.reviews_count", "{count} reviews", { count: formatNumber(summary.count) })}</p>
                  </div>
                </div>
                <ul className="mt-5 space-y-1.5">
                  {summary.distribution.map((d) => (
                    <li key={d.rating} className="flex items-center gap-3 text-[12px] text-[#5E5A52]">
                      <span className="w-3">{d.rating}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFE5D2]">
                        <span className="block h-full rounded-full bg-gradient-to-r from-[#E8B64A] to-[#B08D57] rtl:bg-gradient-to-l" style={{ width: `${summary.count ? (d.count / summary.count) * 100 : 0}%` }} />
                      </span>
                      <span className="w-5 text-end">{d.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 text-[14px] text-[#5E5A52]">{t("reviews_empty", ts("product.reviews_empty", "No reviews yet. Be the first to share your impression."))}</p>
            )}
            <div className="mt-6">
              {signedIn ? (
                <ReviewForm productId={product.id} />
              ) : (
                <Link href={`/account/login?next=/products/${product.slug}`} className={sf.btnSecondary}>
                  {ts("product.sign_in_to_review", "Sign in to write a review")}
                </Link>
              )}
            </div>
          </div>
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl border border-[#EFE5D2] bg-white/70 p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Stars value={r.rating} />
                  {r.verified_purchase ? <Pill tone="green">{t("verified_purchase", ts("product.verified_purchase", "Verified purchase"))}</Pill> : null}
                </div>
                {r.title ? <p className="mt-3 font-display text-[18px]">{r.title}</p> : null}
                <p className="mt-2 text-[14px] leading-relaxed text-[#2A2620]">{r.comment}</p>
                <p className="mt-3 text-[12px] text-[#5E5A52]">
                  {r.author} · {formatDate(r.created_at, { month: "long", year: "numeric" })}
                </p>
              </li>
            ))}
            {reviewsLoading && !reviews.length ? (
              <li className="list-none">
                <ScentLoader size="sm" label={ts("product.loading_reviews", "Loading reviews")} />
              </li>
            ) : null}
            {!reviews.length && !reviewsLoading ? (
              <li className="list-none">
                <EmptyState title={ts("product.reviews_awaiting_title", "Awaiting first impressions")} body={ts("product.reviews_awaiting_body", "Reviews from clients will appear here.")} className="!py-10" />
              </li>
            ) : null}
            {reviews.length ? (
              <li className="list-none">
                <InfiniteLoader
                  hasMore={Boolean(reviewsMeta?.hasNextPage)}
                  paused={reviewsFailed}
                  isLoading={reviewsLoading}
                  onLoadMore={loadMoreReviews}
                  total={reviewsMeta?.totalItems}
                  shown={reviews.length}
                  noun={ts("product.noun_reviews", "reviews")}
                  rootMargin="300px"
                />
              </li>
            ) : null}
          </ul>
        </div>
      </section>

      {/* "You may also like" and anything else: the product layout from the API (nothing while it loads / when missing). */}
      <PageSections sections={layout.sections} pageKey="product" context={{ product }} />

      {/* mobile: sticky add-to-bag bar above the tab bar */}
      <div className="fixed inset-x-0 bottom-[var(--sf-tabbar-h)] z-30 px-3 pb-1.5 lg:hidden">
        <div className="sf-glass-strong mx-auto flex max-w-[520px] items-center gap-3 rounded-full bg-[rgba(255,253,248,0.95)] p-1.5 ps-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-[#0B0B0B]">{product.name}</p>
            <p className="text-[12px] text-[#5E5A52]">
              {money(variant?.price)}
              {variant && product.variants.length > 1 ? ` · ${variant.name}` : ""}
            </p>
          </div>
          <button type="button" disabled={!variant || !inStock || adding} onClick={add} className="sf-btn sf-btn-primary min-h-11 shrink-0 px-5">
            <ShoppingBag size={14} strokeWidth={1.6} aria-hidden="true" />
            {addLabel}
          </button>
        </div>
      </div>
    </main>
  );
}
