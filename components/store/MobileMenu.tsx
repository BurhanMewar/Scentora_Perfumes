"use client";

import { ChevronDown, Heart, Mail, MapPin, Package, Phone, Search, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useId, useRef, useState } from "react";
import { selectIsCustomerAuthenticated } from "@/slice/AuthSlice";
import { selectBrands, selectCollections, selectTopCategories } from "@/slice/CatalogSlice";
import { selectSiteSettings } from "@/slice/ContentSlice";
import { selectWishlistCount } from "@/slice/WishlistSlice";
import { useAppSelector } from "@/store/hooks";
import type { PageLink, PageSettings } from "@/types/models";
import { links, SmartLink } from "@/components/page-builder/sections/shared";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import { useT } from "@/i18n/I18nProvider";
import LanguageSwitcher from "./LanguageSwitcher";
import { isShopLink, Logo } from "./HeaderParts";
import { usePanel } from "./uiStore";
import { useOverlay } from "./useOverlay";

/**
 * Mobile menu: a full-height glass drawer from the start edge (left in LTR, right in RTL) with large tap targets, the layout's navigation
 * (Shop opens into Categories / Brands / Collections), account links, and the contact + social links
 * from the footer layout. Locks page scroll; Esc or the backdrop closes it.
 */
export default function MobileMenu({
  nav,
  brandName,
  tagline,
  footer,
  onClose,
}: {
  nav: PageLink[];
  brandName: string;
  tagline?: string;
  footer: PageSettings;
  onClose: () => void;
}) {
  const pathname = usePathname() ?? "/";
  const signedIn = useAppSelector(selectIsCustomerAuthenticated);
  const wishCount = useAppSelector(selectWishlistCount);
  const settings = useAppSelector(selectSiteSettings);
  const categories = useAppSelector(selectTopCategories);
  const brands = useAppSelector(selectBrands);
  const collections = useAppSelector(selectCollections);
  const t = usePageTexts("global");
  const ts = useT("storefront");
  const [, setSearchOpen] = usePanel("search");
  const panel = useRef<HTMLElement | null>(null);
  useOverlay(panel, onClose);
  const social = links(footer, "social");

  const row = (active: boolean) =>
    `flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-4 text-[13px] uppercase tracking-[0.2em] transition ${
      active ? "bg-[#F6EEDD] text-[#7A5A28]" : "text-[#0B0B0B] hover:bg-white/70"
    }`;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const phone = settings.contact_phone;
  const email = settings.contact_email;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button type="button" tabIndex={-1} aria-label={ts("header.close_menu", "Close menu")} className="sf-anim-fade absolute inset-0 bg-[#2A2620]/35 backdrop-blur-[2px]" onClick={onClose} />
      <aside
        ref={panel}
        id="sf-menu-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={ts("header.menu", "Menu")}
        className="sf-glass-strong sf-anim-start absolute inset-y-0 start-0 flex w-[88%] max-w-[400px] flex-col rounded-e-[28px] bg-[rgba(255,253,248,0.94)]"
      >
        <div className="flex items-center justify-between px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
          <div className="ps-2">
            <Logo brandName={brandName} tagline={tagline} compact />
          </div>
          <button type="button" data-autofocus onClick={onClose} aria-label={ts("header.close_menu", "Close menu")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white">
            <X size={20} strokeWidth={1.4} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              onClose();
              setSearchOpen(true);
            }}
            className="mb-3 mt-1 flex h-12 w-full items-center gap-3 rounded-full border border-[#E2D6BF] bg-white/80 px-4 text-start text-[14px] text-[#7A7266]"
          >
            <Search size={17} strokeWidth={1.4} className="text-[#7A5A28]" aria-hidden="true" />
            {ts("search.placeholder_short", "Search fragrances…")}
          </button>

          <nav aria-label={ts("header.mobile_nav", "Mobile")}>
            <ul className="space-y-1">
              {nav.map((link) =>
                isShopLink(link.href) ? (
                  <li key={link.href}>
                    <Accordion label={link.label} active={isActive("/shop")} rowClass={row}>
                      <SubLink href={link.href} onClose={onClose} strong>
                        {ts("header.all_fragrances", "All fragrances")}
                      </SubLink>
                      <SubGroup title={ts("header.categories", "Categories")}>
                        {categories.map((c) => (
                          <SubLink key={c.id} href={`/shop/${c.slug}`} onClose={onClose}>
                            {c.name}
                          </SubLink>
                        ))}
                      </SubGroup>
                      {brands.length ? (
                        <SubGroup title={ts("header.brands", "Brands")}>
                          {brands.slice(0, 10).map((b) => (
                            <SubLink key={b.id} href={`/brands/${b.slug}`} onClose={onClose}>
                              {b.name}
                            </SubLink>
                          ))}
                          <SubLink href="/brands" onClose={onClose} strong>
                            {ts("header.all_brands", "All brands")}
                          </SubLink>
                        </SubGroup>
                      ) : null}
                      {collections.length ? (
                        <SubGroup title={ts("header.collections", "Collections")}>
                          {collections
                            .filter((c) => c.slug !== "all")
                            .slice(0, 8)
                            .map((c) => (
                              <SubLink key={c.id} href={`/collections/${c.slug}`} onClose={onClose}>
                                {c.name}
                              </SubLink>
                            ))}
                          <SubLink href="/collections" onClose={onClose} strong>
                            {ts("header.all_collections", "All collections")}
                          </SubLink>
                        </SubGroup>
                      ) : null}
                    </Accordion>
                  </li>
                ) : (
                  <li key={link.href}>
                    <Link href={link.href} onClick={onClose} aria-current={isActive(link.href) ? "page" : undefined} className={row(isActive(link.href))}>
                      {link.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </nav>

          <div className="my-4 h-px bg-[#EFE5D2]" />
          <p className="px-4 pb-1 text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">{ts("header.your_account", "Your account")}</p>
          <ul className="space-y-1">
            <IconRow href={signedIn ? "/account" : "/account/login"} icon={<User size={17} strokeWidth={1.4} />} onClose={onClose}>
              {signedIn ? t("account_label", ts("header.my_account", "My account")) : t("sign_in_label", ts("header.sign_in", "Sign in"))}
            </IconRow>
            {signedIn ? (
              <IconRow href="/account" icon={<Package size={17} strokeWidth={1.4} />} onClose={onClose}>
                {ts("header.my_orders", "My orders")}
              </IconRow>
            ) : null}
            <IconRow href="/wishlist" icon={<Heart size={17} strokeWidth={1.4} />} onClose={onClose} count={wishCount}>
              {t("wishlist_label", ts("header.wishlist", "Wishlist"))}
            </IconRow>
            <IconRow href="/track-order" icon={<MapPin size={17} strokeWidth={1.4} />} onClose={onClose}>
              {ts("header.track_order", "Track your order")}
            </IconRow>
          </ul>

          <LanguageSwitcher variant="menu" className="mt-5" />

          <div className="sf-glass mt-5 rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#7A5A28]">{ts("header.customer_care", "Customer care")}</p>
            <ul className="mt-2 space-y-1 text-[14px]">
              {phone ? (
                <li>
                  <a href={`tel:${phone.replace(/\s+/g, "")}`} className="flex min-h-11 items-center gap-3">
                    <Phone size={15} strokeWidth={1.4} className="text-[#B08D57]" aria-hidden="true" />
                    <span dir="ltr">{phone}</span>
                  </a>
                </li>
              ) : null}
              {email ? (
                <li>
                  <a href={`mailto:${email}`} className="flex min-h-11 items-center gap-3 break-all">
                    <Mail size={15} strokeWidth={1.4} className="text-[#B08D57]" aria-hidden="true" />
                    {email}
                  </a>
                </li>
              ) : null}
              <li>
                <Link href="/contact" onClick={onClose} className="flex min-h-11 items-center gap-3 text-[#7A5A28] underline-offset-4 hover:underline">
                  {ts("header.contact_us", "Contact us")} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
                </Link>
              </li>
            </ul>
            {social.length ? (
              <ul className="mt-3 flex flex-wrap gap-2 border-t border-[#EFE5D2] pt-3">
                {social.map((l, i) => (
                  <li key={`${l.href}-${i}`}>
                    <SmartLink href={l.href} className="sf-chip">
                      {l.label}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}

function Accordion({ label, active, rowClass, children }: { label: string; active: boolean; rowClass: (active: boolean) => string; children: ReactNode }) {
  const [open, setOpen] = useState(active);
  const id = useId();
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={rowClass(active)}>
        {label}
        <ChevronDown size={16} strokeWidth={1.5} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div id={id} hidden={!open} className="pb-2 ps-3 pt-1">
        {children}
      </div>
    </div>
  );
}

function SubGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-s border-[#EFE5D2] ps-2">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-[14px] text-[#2A2620] hover:bg-white/70">
        {title}
        <ChevronDown size={14} strokeWidth={1.5} className={`text-[#B08D57] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div id={id} hidden={!open} className="pb-1 ps-2">
        {children}
      </div>
    </div>
  );
}

function SubLink({ href, onClose, strong = false, children }: { href: string; onClose: () => void; strong?: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      onClick={onClose}
      className={`flex min-h-11 items-center rounded-xl px-3 text-[14px] transition hover:bg-white/70 ${strong ? "text-[#7A5A28]" : "text-[#4A443B]"}`}
    >
      {children}
    </Link>
  );
}

function IconRow({ href, icon, onClose, count, children }: { href: string; icon: ReactNode; onClose: () => void; count?: number; children: ReactNode }) {
  return (
    <li>
      <Link href={href} onClick={onClose} className="flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[14px] text-[#0B0B0B] hover:bg-white/70">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#F6EEDD] text-[#7A5A28]" aria-hidden="true">
          {icon}
        </span>
        {children}
        {count ? <span className="ms-auto rounded-full bg-[#F6EEDD] px-2 py-0.5 text-[11px] text-[#7A5A28]">{count}</span> : null}
      </Link>
    </li>
  );
}
