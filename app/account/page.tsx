"use client";

import { Bell, Heart, LogOut, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AddressBook, ChangePasswordForm, NotificationsPanel, ProfileForm, SectionTitle } from "@/components/store/AccountSections";
import InfiniteLoader from "@/components/store/InfiniteLoader";
import { useDate, useMoney, useNumber } from "@/components/store/useMoney";
import { orderTone, useOrderStatusLabel } from "@/components/store/OrderView";
import { useT } from "@/i18n/I18nProvider";
import { logoutCustomer, selectAuth } from "@/slice/AuthSlice";
import { fetchUnreadCount, selectUnreadCount } from "@/slice/NotificationSlice";
import { fetchMyOrders, selectMyOrders, selectMyOrdersMeta, selectOrdersIsLoading } from "@/slice/OrderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageLoader, Pill, sf } from "@/components/store/ui";
import ScentLoader from "@/components/ui/ScentLoader";

const TABS = [{ id: "orders" }, { id: "addresses" }, { id: "notifications" }, { id: "profile" }] as const;
type Tab = (typeof TABS)[number]["id"];
const TAB_ICONS = { orders: Package, addresses: MapPin, notifications: Bell, profile: UserRound } as const;

const ORDERS_PAGE = 10;

function Account() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useSearchParams();
  const { user, isAuthenticated, isInitialized } = useAppSelector(selectAuth);
  const unread = useAppSelector(selectUnreadCount);
  const initialTab = TABS.some((t) => t.id === params.get("tab")) ? (params.get("tab") as Tab) : "orders";
  const [tab, setTab] = useState<Tab>(initialTab);
  // Labels from page-builder layout "account" (untouched labels keep the wording below).
  const at = usePageTexts("account");
  const ts = useT("storefront");
  const num = useNumber();
  const tabLabel = (id: Tab) =>
    id === "orders"
      ? at("orders_heading", ts("account.tab_orders", "Orders"))
      : id === "addresses"
        ? at("addresses_heading", ts("account.tab_addresses", "Addresses"))
        : id === "profile"
          ? at("profile_heading", ts("account.tab_profile", "Profile & security"))
          : ts("account.tab_notifications", "Notifications");

  useEffect(() => {
    if (isInitialized && !isAuthenticated) router.replace("/account/login?next=/account");
  }, [isInitialized, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) void dispatch(fetchUnreadCount());
  }, [dispatch, isAuthenticated]);

  function choose(next: Tab) {
    setTab(next);
    router.replace(next === "orders" ? "/account" : `/account?tab=${next}`, { scroll: false });
  }

  if (!isAuthenticated) return <PageLoader label={ts("account.opening", "Opening your account")} />;

  const initial = (user?.name || user?.email || "S").charAt(0).toUpperCase();

  return (
    <>
      <StoreBreadcrumbs items={[{ label: ts("header.my_account", "My account") }]} contained />
      <main className={`${sf.container} max-w-[1160px] pb-14 pt-6`}>
        <div className="sf-glass relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[28px] p-5 sm:p-8">
          <span aria-hidden="true" className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full bg-[#E8B64A]/20 blur-3xl" />
          <div className="relative flex min-w-0 items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#E9D9B6] to-[#B08D57] font-display text-[24px] text-white shadow-[0_10px_24px_-12px_rgba(122,90,40,0.8)]" aria-hidden="true">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="eyebrow">{at("title", ts("header.my_account", "My account"))}</p>
              <h1 className="sf-dot mt-1 truncate font-display text-[28px] font-normal sm:text-[34px]">
                {user?.name ? ts("account.hello_name", "Hello, {name}", { name: user.name.split(" ")[0] }) : ts("account.hello", "Hello")}
              </h1>
              <p className="truncate text-[13px] text-[#5E5A52]" dir="ltr">
                {user?.email}
              </p>
            </div>
          </div>
          <div className="relative flex w-full flex-wrap gap-2 sm:w-auto">
            <Link href="/wishlist" className={`${sf.btnSecondary} flex-1 px-5 sm:flex-none`}>
              <Heart size={14} strokeWidth={1.6} aria-hidden="true" /> {at("wishlist_heading", ts("header.wishlist", "Wishlist"))}
            </Link>
            <button type="button" onClick={() => void dispatch(logoutCustomer()).then(() => router.replace("/"))} className={`${sf.btnDark} flex-1 px-5 sm:flex-none`}>
              <LogOut size={14} strokeWidth={1.6} aria-hidden="true" /> {at("sign_out", ts("account.sign_out", "Sign out"))}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6">
          <nav
            aria-label={ts("account.sections", "Account sections")}
            className="sf-glass sf-scrollbar-none sticky top-[calc(var(--header-h,84px)+4px)] z-20 -mx-1 overflow-x-auto rounded-full bg-[rgba(255,253,248,0.86)] p-1.5 lg:top-[calc(var(--header-h,96px)+16px)] lg:mx-0 lg:self-start lg:overflow-visible lg:rounded-[24px] lg:p-2"
          >
            <ul className="flex gap-1 lg:flex-col">
              {TABS.map((t) => {
                const Icon = TAB_ICONS[t.id];
                const active = tab === t.id;
                return (
                  <li key={t.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => choose(t.id)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 w-full items-center gap-2.5 whitespace-nowrap rounded-full px-4 text-[12px] uppercase tracking-[0.16em] transition lg:rounded-2xl ${
                        active ? "bg-[#F6EEDD] text-[#7A5A28]" : "text-[#4A443B] hover:bg-white/70 hover:text-[#0B0B0B]"
                      }`}
                    >
                      <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                      {tabLabel(t.id)}
                      {t.id === "notifications" && unread > 0 ? (
                        <span className="ms-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#B08D57] px-1 text-[10px] tracking-normal text-white" aria-label={ts("account.unread_count", "{count} unread", { count: unread })}>
                          {num(unread)}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="sf-glass-strong min-w-0 rounded-[28px] p-5 sm:p-7">
            {tab === "orders" ? <OrdersPanel /> : null}
            {tab === "addresses" ? <AddressBook /> : null}
            {tab === "notifications" ? <NotificationsPanel /> : null}
            {tab === "profile" ? (
              <section>
                <SectionTitle title={at("profile_heading", ts("account.tab_profile", "Profile & security"))} />
                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  <ProfileForm />
                  <ChangePasswordForm />
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}


function OrdersPanel() {
  const dispatch = useAppDispatch();
  const orders = useAppSelector(selectMyOrders);
  const meta = useAppSelector(selectMyOrdersMeta);
  const isLoading = useAppSelector(selectOrdersIsLoading);
  const [failed, setFailed] = useState(false);
  const at = usePageTexts("account");
  const ts = useT("storefront");
  const money = useMoney();
  const num = useNumber();
  const date = useDate();
  const statusLabel = useOrderStatusLabel();

  useEffect(() => {
    void dispatch(fetchMyOrders({ page: 1, limit: ORDERS_PAGE }));
  }, [dispatch]);

  function loadMore() {
    if (isLoading || !meta?.hasNextPage) return;
    setFailed(false);
    void dispatch(fetchMyOrders({ page: meta.page + 1, limit: ORDERS_PAGE })).then((r) => setFailed(r.meta.requestStatus === "rejected"));
  }

  return (
    <section>
      <SectionTitle
        title={at("orders_heading", ts("account.tab_orders", "Orders"))}
        action={meta?.totalItems ? <span className="text-[12px] text-muted">{ts("account.orders_total", "{count} in total", { count: num(meta.totalItems) })}</span> : null}
      />
      {isLoading && !orders.length ? (
        <ScentLoader label={ts("account.loading_orders", "Loading orders")} />
      ) : orders.length ? (
        <ul className="mt-5 space-y-2.5">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/account/orders/${o.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#EFE5D2] bg-white/70 p-3 transition hover:-translate-y-0.5 hover:border-[#D9C08A] hover:bg-white sm:flex-nowrap sm:p-4"
              >
                <div className="flex shrink-0 -space-x-3 rtl:space-x-reverse">
                  {(o.preview_images ?? []).slice(0, 3).map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" width={44} height={56} className="h-14 w-11 rounded-xl border-2 border-white bg-[#FBF8F2] object-cover" />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium" dir="ltr">
                    {o.order_number}
                  </p>
                  <p className="text-[12px] text-[#5E5A52]">
                    {date(o.created_at)} · {ts("cart.items_count", "{count} items", { count: num(o.item_count ?? 0) })}
                  </p>
                </div>
                <Pill tone={orderTone(o.status)}>{statusLabel(o.status)}</Pill>
                <span className="ms-auto text-end text-[14px] sm:w-28">{money(o.total_amount)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={ts("account.no_orders_title", "No orders yet")}
          body={ts("account.no_orders_body", "Your orders and their delivery progress will appear here.")}
          action={
            <Link href="/shop" className={sf.btnPrimary}>
              {ts("account.start_exploring", "Start exploring")}
            </Link>
          }
        />
      )}
      <InfiniteLoader
        hasMore={Boolean(meta?.hasNextPage)}
        paused={failed}
        isLoading={isLoading}
        onLoadMore={loadMore}
        total={meta?.totalItems}
        shown={orders.length}
        noun={ts("account.orders_noun", "orders")}
      />
    </section>
  );
}

export default function AccountPage() {
  return (
    <Suspense>
      <Account />
    </Suspense>
  );
}
