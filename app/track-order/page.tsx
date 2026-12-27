"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState } from "react";
import OrderView from "@/components/store/OrderView";
import { selectOrderError, selectOrderIsTracking, selectTrackedOrder, trackOrder } from "@/slice/OrderSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { PackageSearch } from "lucide-react";
import { FloatingInput } from "@/components/store/AuthFrame";
import StoreBreadcrumbs from "@/components/store/StoreBreadcrumbs";
import { Notice, sf } from "@/components/store/ui";

function Track() {
  const dispatch = useAppDispatch();
  const params = useSearchParams();
  const order = useAppSelector(selectTrackedOrder);
  const isTracking = useAppSelector(selectOrderIsTracking);
  const error = useAppSelector(selectOrderError);
  const [orderNumber, setOrderNumber] = useState(params.get("order") ?? "");
  const [email, setEmail] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    void dispatch(trackOrder({ orderNumber: orderNumber.trim(), email: email.trim() }));
  }

  return (
    <>
      <StoreBreadcrumbs items={[{ label: "Track order" }]} contained />
      <main className={`${sf.container} max-w-[1160px] pb-14 pt-6`}>
        {order ? (
          <OrderView order={order} />
        ) : (
          <form onSubmit={submit} className="sf-glass-strong mx-auto mt-4 max-w-md rounded-[28px] p-6 text-center sm:p-9">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F6EEDD] text-[#7A5A28]" aria-hidden="true">
              <PackageSearch size={22} strokeWidth={1.5} />
            </span>
            <p className="eyebrow mt-4">Orders</p>
            <h1 className="sf-dot mt-2 font-display text-[32px] font-normal">Track your order</h1>
            <p className="mt-2 text-[14px] text-[#5E5A52]">Enter your order number and the email you used at checkout.</p>
            <div className="mt-7 space-y-3 text-left">
              <FloatingInput label="Order number" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="[&_input]:uppercase" />
              <FloatingInput label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            {error ? <Notice className="mt-4 text-left">{error}</Notice> : null}
            <button type="submit" disabled={isTracking} className={`${sf.btnPrimary} mt-6 w-full`}>
              {isTracking ? "Looking…" : "Track"}
            </button>
          </form>
        )}
      </main>
    </>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense>
      <Track />
    </Suspense>
  );
}
