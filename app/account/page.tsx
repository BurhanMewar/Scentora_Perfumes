"use client";

import { Bell, Heart, LogOut, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AddressBook, ChangePasswordForm, NotificationsPanel, ProfileForm, SectionTitle } from "@/components/store/AccountSections";
import InfiniteLoader from "@/components/store/InfiniteLoader";
import { money } from "@/components/store/format";
import { orderStatusLabel, orderTone } from "@/components/store/OrderView";
import { logoutCustomer, selectAuth } from "@/slice/AuthSlice";
import { fetchUnreadCount, selectUnreadCount } from "@/slice/NotificationSlice";
import { fetchMyOrders, selectMyOrders, selectMyOrdersMeta, selectOrdersIsLoading } from "@/slice/OrderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePageTexts } from "@/components/page-builder/usePageLayout";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageLoader, Pill, sf } from "@/components/store/ui";
import ScentLoader from "@/components/ui/ScentLoader";

const TABS = [
  { id: "orders", label: "Orders" },
  { id: "addresses", label: "Addresses" },
  { id: "notifications", label: "Notifications" },
  { id: "profile", label: "Profile & security" },
] as const;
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
  const tabLabel = (id: Tab, builtIn: string) =>
    id === "orders" ? at("orders_heading", builtIn) : id === "addresses" ? at("addresses_heading", builtIn) : id === "profile" ? at("profile_heading", builtIn) : builtIn;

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

  if (!isAuthenticated) return <PageLoader label="Opening your account" />;

  const initial = (user?.name || user?.email || "S").charAt(0).toUpperCase();

  return (
    <>
      <StoreBreadcrumbs items={[{ label: "My account" }]} contained />
      <main className={`${sf.container} max-w-[1160px] pb-14 pt-6`}>
        <div className="sf-glass relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[28px] p-5 sm:p-8">
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#E8B64A]/20 blur-3xl" />
          <div className="relative flex min-w-0 items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#E9D9B6] to-[#B08D57] font-display text-[24px] text-white shadow-[0_10px_24px_-12px_rgba(122,90,40,0.8)]" aria-hidden="true">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="eyebrow">{at("title", "My account")}</p>
              <h1 className="sf-dot mt-1 truncate font-display text-[28px] font-normal sm:text-[34px]">Hello{user?.name ? `, ${user.name.split(" ")[0]}` : ""}</h1>
              <p className="truncate text-[13px] text-[#5E5A52]">{user?.email}</p>
            </div>
          </div>
          <div className="relative flex w-full flex-wrap gap-2 sm:w-auto">
            <Link href="/wishlist" className={`${sf.btnSecondary} flex-1 px-5 sm:flex-none`}>
              <Heart size={14} strokeWidth={1.6} aria-hidden="true" /> {at("wishlist_heading", "Wishlist")}
            </Link>
            <button type="button" onClick={() => void dispatch(logoutCustomer()).then(() => router.replace("/"))} className={`${sf.btnDark} flex-1 px-5 sm:flex-none`}>
              <LogOut size={14} strokeWidth={1.6} aria-hidden="true" /> {at("sign_out", "Sign out")}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6">
          <nav
            aria-label="Account sections"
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
                      {tabLabel(t.id, t.label)}
                      {t.id === "notifications" && unread > 0 ? (
                        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#B08D57] px-1 text-[10px] tracking-normal text-white" aria-label={`${unread} unread`}>
                          {unread}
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
                <SectionTitle title={at("profile_heading", "Profile & security")} />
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
      <SectionTitle title={at("orders_heading", "Orders")} action={meta?.totalItems ? <span className="text-[12px] text-muted">{meta.totalItems} in total</span> : null} />
      {isLoading && !orders.length ? (
        <ScentLoader label="Loading orders" />
      ) : orders.length ? (
        <ul className="mt-5 space-y-2.5">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/account/orders/${o.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#EFE5D2] bg-white/70 p-3 transition hover:-translate-y-0.5 hover:border-[#D9C08A] hover:bg-white sm:flex-nowrap sm:p-4"
              >
                <div className="flex shrink-0 -space-x-3">
                  {(o.preview_images ?? []).slice(0, 3).map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" width={44} height={56} className="h-14 w-11 rounded-xl border-2 border-white bg-[#FBF8F2] object-cover" />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium">{o.order_number}</p>
                  <p className="text-[12px] text-[#5E5A52]">
                    {new Date(o.created_at).toLocaleDateString("en-GB")} · {o.item_count} items
                  </p>
                </div>
                <Pill tone={orderTone(o.status)}>{orderStatusLabel(o.status)}</Pill>
                <span className="ml-auto text-right text-[14px] sm:w-28">{money(o.total_amount)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No orders yet"
          body="Your orders and their delivery progress will appear here."
          action={
            <Link href="/shop" className={sf.btnPrimary}>
              Start exploring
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
        noun="orders"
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
