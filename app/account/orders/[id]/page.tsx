"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import OrderView from "@/components/store/OrderView";
import { selectIsCustomerAuthenticated } from "@/slice/AuthSlice";
import {
  cancelOrder,
  fetchOrderById,
  requestReturn,
  selectCurrentOrder,
  selectOrderError,
  selectOrderIsUpdating,
  selectOrderUpdateError,
} from "@/slice/OrderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { EmptyState, PageLoader, sf } from "@/components/store/ui";
import { useT } from "@/i18n/I18nProvider";

export default function MyOrderPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const signedIn = useAppSelector(selectIsCustomerAuthenticated);
  const order = useAppSelector(selectCurrentOrder);
  const error = useAppSelector(selectOrderError);
  const updateError = useAppSelector(selectOrderUpdateError);
  const isUpdating = useAppSelector(selectOrderIsUpdating);
  const t = useT("storefront");
  const [confirming, setConfirming] = useState<"cancel" | "return" | null>(null);

  useEffect(() => {
    if (signedIn) void dispatch(fetchOrderById(id));
  }, [dispatch, id, signedIn]);

  if (!signedIn) {
    return (
      <main className={`${sf.container} max-w-2xl py-10`}>
        <div className="sf-glass rounded-[28px]">
          <EmptyState
            title={t("order.sign_in_to_view", "Sign in to view this order")}
            action={
              <Link href={`/account/login?next=/account/orders/${id}`} className={sf.btnPrimary}>
                {t("header.sign_in", "Sign in")}
              </Link>
            }
          />
        </div>
      </main>
    );
  }
  if (error && !order) {
    return (
      <main className={`${sf.container} max-w-2xl py-10`}>
        <div className="sf-glass rounded-[28px]">
          <EmptyState
            title={t("order.open_failed", "We couldn’t open this order")}
            body={error}
            action={
              <Link href="/account" className={sf.btnSecondary}>
                {t("order.back_to_account", "Back to my account")}
              </Link>
            }
          />
        </div>
      </main>
    );
  }
  if (!order || order.id !== id) return <PageLoader label={t("order.loading", "Loading your order")} />;

  const action = order.can_cancel ? "cancel" : order.can_return ? "return" : null;
  const run = () => {
    if (action === "cancel") void dispatch(cancelOrder({ id }));
    if (action === "return") void dispatch(requestReturn({ id }));
    setConfirming(null);
  };

  return (
    <>
      <StoreBreadcrumbs items={[{ label: t("header.my_account", "My account"), href: "/account" }, { label: t("order.order_number", "Order {number}", { number: order.order_number }) }]} contained />
      <main className={`${sf.container} max-w-[1160px] pb-14 pt-6`}>
        <div>
          <OrderView
            order={order}
            actions={
              action ? (
                <div className="text-end">
                  {confirming ? (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <span className="text-[13px] text-[#5E5A52]">{action === "cancel" ? t("order.confirm_cancel", "Cancel this order?") : t("order.confirm_return", "Request a return?")}</span>
                      <button type="button" onClick={run} disabled={isUpdating} className="sf-btn sf-btn-dark min-h-11 px-5">
                        {t("common.yes", "Yes")}
                      </button>
                      <button type="button" onClick={() => setConfirming(null)} className="sf-btn sf-btn-secondary min-h-11 px-5">
                        {t("common.no", "No")}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirming(action)} className="sf-btn sf-btn-secondary min-h-11 px-5">
                      {action === "cancel" ? t("order.cancel", "Cancel order") : t("order.request_return", "Request return")}
                    </button>
                  )}
                  {updateError ? <p className="mt-2 text-[12px] text-[#A3271B]">{updateError}</p> : null}
                </div>
              ) : null
            }
          />
        </div>
      </main>
    </>
  );
}
