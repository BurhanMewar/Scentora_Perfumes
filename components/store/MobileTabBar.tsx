"use client";

import { Heart, Home, Search, ShoppingBag, Store, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { selectIsCustomerAuthenticated } from "@/slice/AuthSlice";
import { openCart, selectCartIsOpen, selectCartQuantity } from "@/slice/CartSlice";
import { selectWishlistCount } from "@/slice/WishlistSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import { useT } from "@/i18n/I18nProvider";
import { CountBadge } from "./HeaderParts";
import { usePanel } from "./uiStore";

/**
 * Mobile-only bottom tab bar (Home, Shop, Search, Wishlist, Bag, Account). It respects the home-indicator
 * safe area; the shell adds matching bottom padding (--sf-tabbar-h) so it never covers content.
 */
export default function MobileTabBar() {
  const dispatch = useAppDispatch();
  const pathname = usePathname() ?? "/";
  const cartCount = useAppSelector(selectCartQuantity);
  const cartOpen = useAppSelector(selectCartIsOpen);
  const wishCount = useAppSelector(selectWishlistCount);
  const signedIn = useAppSelector(selectIsCustomerAuthenticated);
  const [searchOpen, setSearchOpen] = usePanel("search");
  const t = usePageTexts("global");
  const ts = useT("storefront");

  const shopActive = ["/shop", "/brands", "/collections", "/best-sellers", "/products"].some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const accountActive = pathname.startsWith("/account");

  return (
    <nav
      aria-label={ts("tabbar.label", "Quick links")}
      className="fixed inset-x-0 bottom-0 z-40 px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
    >
      <ul className="sf-glass mx-auto grid h-[58px] max-w-[520px] grid-cols-6 items-stretch rounded-[22px] bg-[rgba(255,253,248,0.9)] px-1">
        <Tab href="/" label={ts("tabbar.home", "Home")} active={pathname === "/"} icon={<Home size={20} strokeWidth={1.4} />} />
        <Tab href="/shop" label={ts("nav.shop", "Shop")} active={shopActive} icon={<Store size={20} strokeWidth={1.4} />} />
        <Tab label={t("search_label", ts("header.search", "Search"))} active={searchOpen} onClick={() => setSearchOpen(true)} icon={<Search size={20} strokeWidth={1.4} />} />
        <Tab href="/wishlist" label={t("wishlist_label", ts("header.wishlist", "Wishlist"))} active={pathname === "/wishlist"} count={wishCount} icon={<Heart size={20} strokeWidth={1.4} />} />
        <Tab
          label={t("cart_label", ts("header.bag", "Bag"))}
          active={cartOpen || pathname === "/cart"}
          count={cartCount}
          onClick={() => dispatch(openCart())}
          icon={<ShoppingBag size={20} strokeWidth={1.4} />}
        />
        <Tab href={signedIn ? "/account" : "/account/login"} label={ts("header.account", "Account")} active={accountActive} icon={<User size={20} strokeWidth={1.4} />} />
      </ul>
    </nav>
  );
}

function Tab({ href, label, icon, active, count = 0, onClick }: { href?: string; label: string; icon: ReactNode; active: boolean; count?: number; onClick?: () => void }) {
  const t = useT("storefront");
  const cls = `relative flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] tracking-[0.04em] transition ${
    active ? "text-[#7A5A28]" : "text-[#4A443B] hover:text-[#0B0B0B]"
  }`;
  const inner = (
    <>
      <span className={`relative grid h-7 w-11 place-items-center rounded-full transition ${active ? "bg-[#F6EEDD]" : ""}`}>
        {icon}
        <CountBadge count={count} className="-end-0.5 -top-1" />
      </span>
      <span className="max-w-full truncate px-0.5">{label}</span>
    </>
  );
  const aria = count ? t("header.count_label", "{label}, {count} items", { label, count }) : label;
  return (
    <li className="min-w-0">
      {href ? (
        <Link href={href} aria-label={aria} aria-current={active ? "page" : undefined} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} aria-label={aria} className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}
