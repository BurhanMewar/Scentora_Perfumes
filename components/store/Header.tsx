"use client";

import { ChevronDown, Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type FocusEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { selectIsCustomerAuthenticated } from "@/slice/AuthSlice";
import { openCart, selectCartQuantity } from "@/slice/CartSlice";
import { fetchBrands, fetchCategories, fetchCollections, selectBrands, selectCollections, selectTopCategories } from "@/slice/CatalogSlice";
import { selectSiteSettings } from "@/slice/ContentSlice";
import { selectWishlistCount } from "@/slice/WishlistSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import AnnouncementBar from "@/components/page-builder/sections/AnnouncementBar";
import { links, str } from "@/components/page-builder/sections/shared";
import { useGlobalLayout } from "@/components/page-builder/useGlobalLayout";
import { useT } from "@/i18n/I18nProvider";
import { NAV_LINKS } from "./format";
import LanguageSwitcher from "./LanguageSwitcher";
import MobileMenu from "./MobileMenu";
import SearchPalette from "./SearchPalette";
import { CountBadge, isShopLink, Logo } from "./HeaderParts";
import { sf } from "./ui";
import { useDismissedAnnouncement, usePanel, useScrolled } from "./uiStore";

/**
 * Floating glass header. Desktop: an inset pill (logo · centred nav with the Shop mega menu · search,
 * account, wishlist, bag) that shrinks and turns more opaque on scroll. Mobile: a compact pill (menu ·
 * logo · search · bag); the rest lives in the menu drawer and the bottom tab bar.
 * Brand, nav, announcement and labels come from page-builder layout "global" (API). While it loads the nav shows
 * skeleton pills; if it is unavailable the nav falls back to the main routes with translated labels.
 */
export default function Header() {
  const dispatch = useAppDispatch();
  const pathname = usePathname() ?? "/";
  const cartCount = useAppSelector(selectCartQuantity);
  const wishCount = useAppSelector(selectWishlistCount);
  const signedIn = useAppSelector(selectIsCustomerAuthenticated);
  const sitePromo = useAppSelector(selectSiteSettings).promo_banner_text;
  const { announcement, header, footer, source, loading, t } = useGlobalLayout();
  const ts = useT("storefront");
  // No global layout from the API: the site setting's promo text (if any) is used instead.
  const promoSettings = source === "default" ? (sitePromo ? { text: sitePromo, href: null } : null) : announcement;
  const promoText = promoSettings ? str(promoSettings, "text") : "";
  const [dismissed, dismiss] = useDismissedAnnouncement();
  const navLinks = links(header, "nav");
  const nav = navLinks.length ? navLinks : loading ? [] : NAV_LINKS.map((l) => ({ href: l.href, label: ts(l.key, l.label) }));
  const brandName = str(header, "brand_name") || ts("brand.wordmark", "SCENTUB");
  const tagline = str(header, "tagline");
  const scrolled = useScrolled(12);
  const [menuOpen, setMenuOpen] = usePanel("menu");
  const [searchOpen, setSearchOpen] = usePanel("search");
  const categories = useAppSelector(selectTopCategories);
  const brands = useAppSelector(selectBrands);
  const collections = useAppSelector(selectCollections);

  // The mega menu and the drawer list the catalogue: load it once.
  useEffect(() => {
    if (!categories.length) void dispatch(fetchCategories());
    if (!brands.length) void dispatch(fetchBrands());
    if (!collections.length) void dispatch(fetchCollections());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount
  }, [dispatch]);

  // Publish the header's height as --header-h so sticky toolbars (listing filters, account tabs) sit beneath it.
  const headerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty("--header-h", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const accountHref = signedIn ? "/account" : "/account/login";
  const accountLabel = signedIn ? t("account_label", ts("header.account", "Account")) : t("sign_in_label", ts("header.sign_in", "Sign in"));
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {promoSettings && promoText && dismissed !== promoText ? <AnnouncementBar settings={promoSettings} onDismiss={() => dismiss(promoText)} /> : null}

      <header ref={headerRef} className="pointer-events-none sticky top-0 z-40 px-3 pt-2 sm:px-4 lg:px-6 lg:pt-3">
        <div className="pointer-events-auto relative mx-auto max-w-[1320px]">
          <div
            className={`sf-glass grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full ps-1.5 pe-1.5 transition-[height,background-color,box-shadow] duration-300 sm:ps-3 sm:pe-2 lg:ps-6 ${
              scrolled
                ? "h-14 bg-[rgba(255,253,248,0.9)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_18px_40px_-22px_rgba(122,90,40,0.45)]"
                : "h-[60px] lg:h-[72px]"
            }`}
          >
            {/* start: menu (mobile) / logo (desktop) */}
            <div className="flex min-w-0 items-center">
              <button
                type="button"
                className={`${sf.iconButton} lg:hidden`}
                aria-label={ts("header.open_menu", "Open menu")}
                aria-expanded={menuOpen}
                aria-controls="sf-menu-drawer"
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={21} strokeWidth={1.4} />
              </button>
              <div className="hidden lg:block">
                <Logo brandName={brandName} tagline={tagline} />
              </div>
            </div>

            {/* centre: logo (mobile) / nav (desktop) */}
            <div className="flex min-w-0 justify-center">
              <div className="lg:hidden">
                <Logo brandName={brandName} tagline={tagline} compact />
              </div>
              <nav aria-label={ts("header.primary_nav", "Primary")} className="hidden items-center gap-1 lg:flex">
                {loading && !nav.length
                  ? [0, 1, 2, 3].map((i) => <span key={i} aria-hidden="true" className="h-4 w-20 animate-pulse rounded-full bg-[#EFE5D2]/80" />)
                  : null}
                {nav.map((link) =>
                  isShopLink(link.href) ? (
                    <MegaMenu key={link.href} label={link.label} href={link.href} active={isActive("/shop")} />
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={isActive(link.href) ? "page" : undefined}
                      className={`inline-flex h-10 items-center rounded-full px-4 text-[12px] uppercase tracking-[0.18em] transition ${
                        isActive(link.href) ? "bg-[#F6EEDD] text-[#7A5A28]" : "text-[#0B0B0B] hover:bg-white/70 hover:text-[#7A5A28]"
                      }`}
                    >
                      {link.label}
                    </Link>
                  ),
                )}
              </nav>
            </div>

            {/* end: actions */}
            <div className="flex items-center justify-end gap-0.5">
              <LanguageSwitcher className="hidden lg:block" />
              <button
                type="button"
                className={sf.iconButton}
                aria-label={t("search_label", ts("header.search", "Search"))}
                aria-expanded={searchOpen}
                aria-haspopup="dialog"
                onClick={() => setSearchOpen(true)}
              >
                <Search size={19} strokeWidth={1.4} />
              </button>
              <Link href={accountHref} className={`${sf.iconButton} hidden lg:grid`} aria-label={accountLabel} title={accountLabel}>
                <User size={19} strokeWidth={1.4} />
              </Link>
              <Link href="/wishlist" className={`${sf.iconButton} hidden lg:grid`} aria-label={ts("header.count_label", "{label}, {count} items", { label: t("wishlist_label", ts("header.wishlist", "Wishlist")), count: wishCount })}>
                <Heart size={19} strokeWidth={1.4} />
                <CountBadge count={wishCount} className="-end-0.5 top-0.5" />
              </Link>
              <button
                type="button"
                className={`${sf.iconButton} lg:bg-[#0B0B0B] lg:text-white lg:hover:bg-[#2A2620] lg:hover:text-white`}
                aria-label={ts("header.count_label", "{label}, {count} items", { label: t("cart_label", ts("header.bag", "Bag")), count: cartCount })}
                onClick={() => dispatch(openCart())}
              >
                <ShoppingBag size={19} strokeWidth={1.4} />
                <CountBadge count={cartCount} className="-end-0.5 top-0.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {menuOpen ? <MobileMenu nav={nav} brandName={brandName} tagline={tagline} footer={footer} onClose={() => setMenuOpen(false)} /> : null}
      {searchOpen ? <SearchPalette onClose={() => setSearchOpen(false)} /> : null}
    </>
  );
}

// ---- mega menu ------------------------------------------------------------------------------------------

const cleanCategory = (name: string) => name.replace(/(Fragrances|Scents)$/, "").trim();

function MegaMenu({ label, href, active }: { label: string; href: string; active: boolean }) {
  const pathname = usePathname() ?? "/";
  const t = useT("storefront");
  const categories = useAppSelector(selectTopCategories);
  const brands = useAppSelector(selectBrands);
  const collections = useAppSelector(selectCollections);
  // Remembers the page it was opened on, so navigating closes it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = () => {
    cancelClose();
    setOpenPath(pathname);
  };
  const hide = () => {
    cancelClose();
    setOpenPath(null);
  };
  const hideSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpenPath(null), 160);
  };

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hide();
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      hide();
      triggerRef.current?.focus();
    }
  }

  const featured = collections.find((c) => c.slug !== "all" && (c.image_url || c.images[0])) ?? null;
  const featuredImage = featured ? (featured.image_url ?? featured.images[0]) : null;
  const columnLink = "flex min-h-9 items-center rounded-lg px-2 -mx-2 text-[14px] text-[#2A2620] transition hover:bg-[#FBF5EA] hover:text-[#7A5A28]";
  const heading = "mb-2 text-[10px] font-medium uppercase tracking-[0.3em] text-[#7A5A28]";
  const viewAll = "mt-2 inline-flex min-h-9 items-center text-[11px] uppercase tracking-[0.2em] text-[#0B0B0B] underline-offset-4 hover:underline";

  return (
    <div onMouseEnter={show} onMouseLeave={hideSoon} onFocus={show} onBlur={onBlur} onKeyDown={onKeyDown}>
      <div className={`flex h-10 items-center rounded-full transition ${active || open ? "bg-[#F6EEDD] text-[#7A5A28]" : "text-[#0B0B0B] hover:bg-white/70"}`}>
        <Link href={href} aria-current={active ? "page" : undefined} onClick={hide} className="inline-flex h-10 items-center ps-4 pe-1 text-[12px] uppercase tracking-[0.18em]">
          {label}
        </Link>
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls="sf-mega-menu"
          aria-label={t("header.submenu", "{label} menu", { label })}
          onClick={() => (open ? hide() : show())}
          className="grid h-10 w-8 place-items-center rounded-full"
        >
          <ChevronDown size={14} strokeWidth={1.6} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open ? (
        <div className="absolute inset-x-0 top-full z-50 pt-3" onMouseEnter={cancelClose}>
          <div id="sf-mega-menu" className="sf-popover sf-anim-pop grid grid-cols-[1fr_1fr_1fr_300px] !bg-[#FFFDF8] gap-8 rounded-3xl p-7 xl:grid-cols-[1fr_1fr_1fr_340px]">
            <div>
              <p className={heading}>{t("header.categories", "Categories")}</p>
              <ul>
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link href={`/shop/${c.slug}`} onClick={hide} className={columnLink}>
                      {cleanCategory(c.name)}
                      <span className="ms-auto text-[11px] text-[#7A7266]">{c.product_count}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/best-sellers" onClick={hide} className={columnLink}>
                    {t("nav.best_sellers_short", "Best sellers")}
                  </Link>
                </li>
              </ul>
              <Link href={href} onClick={hide} className={viewAll}>
                {t("header.all_fragrances", "All fragrances")} <span aria-hidden="true" className="ms-1 inline-block rtl:-scale-x-100">→</span>
              </Link>
            </div>
            <div>
              <p className={heading}>{t("header.brands", "Brands")}</p>
              <ul>
                {brands.slice(0, 8).map((b) => (
                  <li key={b.id}>
                    <Link href={`/brands/${b.slug}`} onClick={hide} className={columnLink}>
                      {b.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/brands" onClick={hide} className={viewAll}>
                {t("header.all_brands", "All brands")} <span aria-hidden="true" className="ms-1 inline-block rtl:-scale-x-100">→</span>
              </Link>
            </div>
            <div>
              <p className={heading}>{t("header.collections", "Collections")}</p>
              <ul>
                {collections
                  .filter((c) => c.slug !== "all")
                  .slice(0, 7)
                  .map((c) => (
                    <li key={c.id}>
                      <Link href={`/collections/${c.slug}`} onClick={hide} className={columnLink}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
              </ul>
              <Link href="/collections" onClick={hide} className={viewAll}>
                {t("header.all_collections", "All collections")} <span aria-hidden="true" className="ms-1 inline-block rtl:-scale-x-100">→</span>
              </Link>
            </div>
            <Link
              href={featured ? `/collections/${featured.slug}` : "/best-sellers"}
              onClick={hide}
              className="group relative block min-h-[260px] overflow-hidden rounded-2xl bg-[#2A2620]"
            >
              {featuredImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={featuredImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 transition duration-700 group-hover:scale-[1.04]" />
              ) : null}
              <span className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/80 via-[#0B0B0B]/10 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                <span className="block text-[10px] uppercase tracking-[0.32em] text-[#E9D9B6]">{featured ? t("header.featured_collection", "Featured collection") : t("header.the_signatures", "The signatures")}</span>
                <span className="mt-1.5 block font-display text-[24px] leading-tight">{featured ? featured.name : t("nav.best_sellers_short", "Best sellers")}</span>
                <span className="mt-3 inline-flex h-9 items-center rounded-full border border-[#E9D9B6]/70 px-4 text-[10px] uppercase tracking-[0.26em]">{t("common.explore", "Explore")}</span>
              </span>
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
