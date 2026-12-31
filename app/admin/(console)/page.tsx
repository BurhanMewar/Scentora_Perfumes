"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Boxes, Clock, CreditCard, MapPin, Package, Repeat, ShoppingBag, Sparkles, TrendingUp, Truck, UserRound, Warehouse } from "lucide-react";
import { AreaTrend, Donut, SparkBars, type TrendPoint } from "@/components/admin/DashboardCharts";
import { DetailRows, Drawer } from "@/components/admin/form";
import PerfumeSprayArt from "@/components/admin/PerfumeSprayArt";
import { Alert, Badge, Card, CardHeader, EmptyState, IconTile, PageHeader, Spinner, StatusBadge, ViewAll, formatDate, formatMoney, humanize } from "@/components/admin/ui";
import { type Msg, type TFunction, adminLocale, msg, tm, useAdminT } from "@/components/admin/i18n";
import { selectStaff } from "@/slice/CmsAuthSlice";
import { fetchDashboard, selectDashboard, selectDashboardDays, selectDashboardError, selectDashboardIsLoading } from "@/slice/DashboardSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Dashboard, DashboardRecentOrder, DashboardShipment, OrderStatus } from "@/types/models";

const big = "font-[family-name:var(--font-cms-display)] font-semibold leading-none text-[#0B0B0B]";
const money = (n: number) => formatMoney(n);

function greeting(t: TFunction, name?: string | null) {
  const h = new Date().getHours();
  const first = name ? name.split(" ")[0] : "";
  if (h < 12) return first ? t("dashboard.greeting.morning_name", "Good morning, {name}", { name: first }) : t("dashboard.greeting.morning", "Good morning");
  if (h < 18) return first ? t("dashboard.greeting.afternoon_name", "Good afternoon, {name}", { name: first }) : t("dashboard.greeting.afternoon", "Good afternoon");
  return first ? t("dashboard.greeting.evening_name", "Good evening, {name}", { name: first }) : t("dashboard.greeting.evening", "Good evening");
}

function ChangeBadge({ value, suffix, invert }: { value: number | null | undefined; suffix?: string; invert?: boolean }) {
  const t = useAdminT();
  if (value === null || value === undefined) return <span className="text-xs text-[#8F8676]">{t("dashboard.no_earlier_data", "No earlier data")}</span>;
  const good = invert ? value <= 0 : value >= 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={`rounded-full px-2 py-0.5 font-medium ${good ? "bg-[#E5F4EA] text-[#1F6B3A]" : "bg-[#FBE7E5] text-[#A3271B]"}`}>
        {value >= 0 ? "▲" : "▼"} {Math.abs(value).toFixed(Math.abs(value) < 10 ? 1 : 0)}%
      </span>
      <span className="text-[#8F8676]">{suffix ?? t("dashboard.vs_previous", "vs previous period")}</span>
    </span>
  );
}

const FULFILMENT: { key: OrderStatus[]; label: Msg; color: string }[] = [
  { key: ["PENDING"], label: msg("dashboard.fulfilment.pending", "Pending"), color: "#D69A2D" },
  { key: ["ACCEPTED", "PROCESSING"], label: msg("dashboard.fulfilment.processing", "Confirmed / processing"), color: "#4C7FC4" },
  { key: ["DISPATCHED"], label: msg("dashboard.fulfilment.packed", "Packed"), color: "#B5893F" },
  { key: ["SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY"], label: msg("dashboard.fulfilment.shipped", "Shipped"), color: "#8A6A35" },
  { key: ["DELIVERED"], label: msg("dashboard.fulfilment.delivered", "Delivered"), color: "#2F8F5B" },
  { key: ["CANCELLED", "REJECTED"], label: msg("dashboard.fulfilment.cancelled", "Cancelled"), color: "#C4473A" },
];

function MiniKpi({ icon, label, value, change, invert }: { icon: ReactNode; label: string; value: string; change?: number | null; invert?: boolean }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5">
        <IconTile>{icon}</IconTile>
        <span className="text-[13px] text-[#5E5A52]">{label}</span>
      </div>
      <p className={`${big} mt-4 text-[1.9rem]`}>{value}</p>
      {change !== undefined ? <div className="mt-2"><ChangeBadge value={change} invert={invert} /></div> : null}
    </Card>
  );
}

function ShipmentModal({ shipment, onClose }: { shipment: DashboardShipment; onClose: () => void }) {
  const t = useAdminT();
  return (
    <Drawer open eyebrow={t("dashboard.live_shipments", "Live shipments")} title={t("dashboard.shipment.title", "Shipment · #{number}", { number: shipment.order_number })} onClose={onClose}>
      <DetailRows
        rows={[
          { label: t("dashboard.shipment.order", "Order"), value: <Link href={`/admin/orders/${shipment.id}`} className="text-[#8A6A35] hover:underline">{shipment.order_number}</Link> },
          { label: t("common.status", "Status"), value: <StatusBadge status={shipment.status} /> },
          ...(shipment.customer_name ? [{ label: t("dashboard.shipment.customer", "Customer"), value: shipment.customer_name }] : []),
          ...(shipment.city || shipment.area ? [{ label: t("dashboard.shipment.destination", "Destination"), value: [shipment.area, shipment.city].filter(Boolean).join(", ") }] : []),
          { label: t("dashboard.shipment.courier", "Courier"), value: shipment.courier || shipment.courier_name || "—" },
          ...(shipment.dispatched_at ? [{ label: t("dashboard.shipment.dispatched", "Dispatched"), value: formatDate(shipment.dispatched_at) }] : []),
          {
            label: t("dashboard.shipment.tracking", "Tracking"),
            value: shipment.tracking_url ? (
              <a href={shipment.tracking_url} target="_blank" rel="noreferrer" className="text-[#8A6A35] hover:underline">{shipment.tracking_number || t("dashboard.shipment.track", "Track")} ↗</a>
            ) : (
              shipment.tracking_number || "—"
            ),
          },
          ...(shipment.total_amount ? [{ label: t("dashboard.shipment.amount", "Amount"), value: formatMoney(shipment.total_amount) }] : []),
          { label: t("dashboard.shipment.last_update", "Last update"), value: shipment.updated_at ? `${formatDate(shipment.updated_at)} ${new Date(shipment.updated_at).toLocaleTimeString(adminLocale(), { hour: "2-digit", minute: "2-digit" })}` : "—" },
        ]}
      />
    </Drawer>
  );
}

function trendPoints(s: Dashboard): TrendPoint[] {
  if (s.trend?.length) return s.trend.map((t) => ({ date: t.date, current: Number(t.total) || 0, previous: t.previous_total !== undefined ? Number(t.previous_total) || 0 : undefined, orders: t.orders }));
  return (s.daily ?? []).map((d) => ({ date: d.date, current: Number(d.revenue) || 0, orders: d.orders }));
}

function timeAgo(t: TFunction, iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return t("dashboard.time.just_now", "just now");
  if (mins < 60) return t("dashboard.time.minutes_ago", "{count} min ago", { count: mins });
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return t("dashboard.time.hours_ago", "{count} h ago", { count: hrs });
  return formatDate(iso);
}

export default function DashboardPage() {
  const t = useAdminT();
  const dispatch = useAppDispatch();
  const summary = useAppSelector(selectDashboard);
  const days = useAppSelector(selectDashboardDays);
  const isLoading = useAppSelector(selectDashboardIsLoading);
  const error = useAppSelector(selectDashboardError);
  const staff = useAppSelector(selectStaff);
  const [shipment, setShipment] = useState<DashboardShipment | null>(null);

  useEffect(() => {
    void dispatch(fetchDashboard());
  }, [dispatch]);

  const points = useMemo(() => (summary ? trendPoints(summary) : []), [summary]);

  return (
    <>
      <PageHeader eyebrow={t("dashboard.eyebrow", "Overview · last {days} days", { days: summary?.period?.days ?? days })} title={t("dashboard.title", "Dashboard")} description={t("dashboard.description", "Revenue, orders and what needs your attention.")} />
      {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
      {isLoading && !summary ? <Spinner /> : null}

      {summary ? <DashboardBody summary={summary} points={points} greetingText={greeting(t, staff?.name)} onShipment={setShipment} isRefreshing={isLoading} /> : null}
      {shipment ? <ShipmentModal shipment={shipment} onClose={() => setShipment(null)} /> : null}
    </>
  );
}

function DashboardBody({ summary, points, greetingText, onShipment, isRefreshing }: { summary: Dashboard; points: TrendPoint[]; greetingText: string; onShipment: (s: DashboardShipment) => void; isRefreshing: boolean }) {
  const sales = summary.sales;
  const total = Number(sales?.total ?? summary.revenue) || 0;
  const orders = sales?.orders ?? summary.orders;
  const lowCount = summary.inventory?.low_stock ?? summary.alerts?.low_stock ?? summary.low_stock.length;
  const fulfilment = summary.fulfilment
    ? FULFILMENT.map((f) => ({ ...f, count: f.key.reduce((n, k) => n + (summary.fulfilment?.[k] ?? 0), 0) }))
    : null;
  const fulfilmentMax = fulfilment ? Math.max(1, ...fulfilment.map((f) => f.count)) : 1;
  const recent = summary.recent_orders as DashboardRecentOrder[];
  const kpis = summary.kpis;
  const t = useAdminT();

  return (
    <div className={`space-y-5 ${isRefreshing ? "opacity-70 transition-opacity" : ""}`}>
      {/* Hero row */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -end-10 -top-16 h-56 w-56 rounded-full bg-[#E8B64A]/15 blur-3xl" aria-hidden="true" />
          <div className="relative grid items-center gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8A6A35]">Scentub Parfums</p>
              <h2 className="mt-2 font-[family-name:var(--font-cms-display)] text-[2rem] leading-tight text-[#0B0B0B]">
                {greetingText}
                <span className="text-[#B08D57]">.</span>
              </h2>
              <p className="mt-2 text-[13px] text-[#5E5A52]">
                {summary.inventory?.total_units !== undefined ? `${t("dashboard.units_in_stock", "{count} units in stock", { count: summary.inventory.total_units.toLocaleString("en-GB") })} · ` : ""}
                {lowCount === 1 ? t("dashboard.low_sizes_one", "1 product size low") : t("dashboard.low_sizes", "{count} product sizes low", { count: lowCount })}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/admin/orders?status=PENDING" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#A07A40] to-[#8A6A35] px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(138,106,53,0.8)]">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  {t("dashboard.awaiting_action", "{count} awaiting action", { count: summary.alerts?.pending_orders ?? summary.awaiting_action })}
                </Link>
                <Link href="/admin/inventory?low_stock=1" className="inline-flex items-center gap-2 rounded-xl border border-[#E2D6BF] bg-white/80 px-4 py-2.5 text-[13px] font-medium text-[#0B0B0B] hover:border-[#B08D57]">
                  <Warehouse className="h-4 w-4 text-[#8A6A35]" aria-hidden="true" />
                  {t("dashboard.restock", "Restock")}
                </Link>
              </div>
            </div>
            <PerfumeSprayArt className="mx-auto h-auto w-full max-w-[420px]" />
          </div>
        </Card>

        <Card className="flex flex-col p-6">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2.5 text-[14px] font-medium"><IconTile><TrendingUp className="h-4 w-4" /></IconTile>{t("dashboard.total_sales", "Total sales")}</span>
            <ViewAll href="/admin/orders" />
          </div>
          <p className={`${big} mt-5 text-[2.6rem]`}>{formatMoney(total)}</p>
          <div className="mt-2"><ChangeBadge value={sales?.change_pct ?? summary.revenue_change_pct} /></div>
          {points.length ? <div className="mt-5"><SparkBars values={points.map((p) => p.current)} /></div> : null}
          <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-[#EFE5D2] pt-4 text-[13px]">
            <div>
              <dt className="text-xs text-[#8F8676]">{t("dashboard.orders", "Orders")}</dt>
              <dd className="mt-1 font-semibold">{orders}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8F8676]">{t("dashboard.items_sold", "Items sold")}</dt>
              <dd className="mt-1 font-semibold">{sales?.items_sold ?? summary.top_products.reduce((n, p) => n + p.units, 0)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8F8676]">{t("dashboard.avg_order", "Avg order")}</dt>
              <dd className="mt-1 font-semibold">{formatMoney(sales?.avg_order_value ?? summary.average_order_value)}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* Trend + fulfilment */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {points.length ? (
          <Card>
            <CardHeader title={t("dashboard.revenue_trend", "Revenue trend")} icon={<TrendingUp className="h-4 w-4" />} action={<span className="text-xs text-[#8F8676]">{t("dashboard.this_period", "{amount} this period", { amount: formatMoney(points.reduce((n, p) => n + p.current, 0)) })}</span>} />
            <div className="p-5"><AreaTrend points={points} format={money} /></div>
          </Card>
        ) : null}
        {fulfilment ? (
          <Card>
            <CardHeader title={t("dashboard.order_fulfilment", "Order fulfilment")} icon={<Package className="h-4 w-4" />} action={<ViewAll href="/admin/orders" />} />
            <ul className="space-y-4 p-5">
              {fulfilment.map((f) => (
                <li key={f.label.key}>
                  <div className="mb-1.5 flex items-center justify-between text-[13px]">
                    <span className="text-[#4A443B]">{tm(t, f.label)}</span>
                    <span className="font-semibold">{f.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3EBDC]">
                    <div className="h-2 rounded-full" style={{ width: `${(f.count / fulfilmentMax) * 100}%`, background: f.color, minWidth: f.count ? 6 : 0 }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>

      {/* Mini KPIs */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <MiniKpi icon={<Boxes className="h-4 w-4" />} label={t("dashboard.kpi.products", "Products")} value={String(kpis?.products ?? summary.active_products)} change={kpis?.products_change_pct} />
        {kpis?.customers !== undefined ? <MiniKpi icon={<UserRound className="h-4 w-4" />} label={t("dashboard.kpi.customers", "Customers")} value={kpis.customers.toLocaleString("en-GB")} change={kpis.customers_change_pct} /> : <MiniKpi icon={<UserRound className="h-4 w-4" />} label={t("dashboard.kpi.new_customers", "New customers")} value={String(summary.new_customers)} />}
        {kpis?.returning_customers_pct !== undefined && kpis.returning_customers_pct !== null ? <MiniKpi icon={<Repeat className="h-4 w-4" />} label={t("dashboard.kpi.returning_customers", "Returning customers")} value={`${Math.round(kpis.returning_customers_pct)}%`} change={kpis.returning_customers_change_pct} /> : null}
        {kpis?.avg_delivery_days !== undefined && kpis.avg_delivery_days !== null ? <MiniKpi icon={<Clock className="h-4 w-4" />} label={t("dashboard.kpi.avg_delivery", "Avg delivery time")} value={t("dashboard.kpi.days", "{count} days", { count: kpis.avg_delivery_days.toFixed(1) })} change={kpis.avg_delivery_days_change_pct} invert /> : null}
      </div>

      {/* Orders, areas, shipments */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title={t("dashboard.recent_orders", "Recent orders")} icon={<ShoppingBag className="h-4 w-4" />} action={<ViewAll href="/admin/orders" />} />
          {recent.length ? (
            <div className="max-h-[380px] overflow-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead>
                  <tr className="text-start text-[10px] uppercase tracking-[0.14em] text-[#7A7266]">
                    {[
                      t("dashboard.recent.order", "Order"),
                      t("dashboard.recent.customer", "Customer"),
                      t("dashboard.recent.items", "Items"),
                      t("dashboard.recent.amount", "Amount"),
                      t("dashboard.recent.payment", "Payment"),
                      t("dashboard.recent.placed", "Placed"),
                    ].map((h) => (
                      <th key={h} scope="col" className="sticky top-0 z-10 bg-[#FBF7EF] px-5 py-2.5 text-start font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="border-t border-[#F3EBDC] hover:bg-[#FBF5EA]/70">
                      <td className="px-5 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-[#8A6A35]">#{o.order_number}</Link></td>
                      <td className="px-5 py-3 text-[#4A443B]">{o.customer_name ?? o.customer_email}</td>
                      <td className="px-5 py-3">{o.items_count ?? o.item_count ?? "—"}</td>
                      <td className="px-5 py-3 font-medium">{formatMoney(o.total ?? o.total_amount)}</td>
                      <td className="px-5 py-3">{o.payment_status ? <StatusBadge status={o.payment_status} /> : <StatusBadge status={o.status} />}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-[#8F8676]">{timeAgo(t, o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title={t("dashboard.no_orders", "No orders yet")} description={t("dashboard.no_orders_hint", "Orders placed on the storefront appear here.")} />
          )}
        </Card>

        <div className="space-y-5">
          {summary.shipments ? (
            <Card>
              <CardHeader title={t("dashboard.live_shipments", "Live shipments")} icon={<Truck className="h-4 w-4" />} action={<ViewAll href="/admin/orders?status=SHIPPED" />} />
              {summary.shipments.length ? (
                <ul className="max-h-[260px] overflow-y-auto">
                  {summary.shipments.map((s) => (
                    <li key={s.id} className="border-t border-[#F3EBDC] first:border-0">
                      <button type="button" onClick={() => onShipment(s)} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-start hover:bg-[#FBF5EA]/70">
                        <span className="min-w-0">
                          <span className="block font-medium">#{s.order_number}</span>
                          <span className="block truncate text-xs text-[#8F8676]">{[s.courier ?? s.courier_name, s.tracking_number].filter(Boolean).join(" · ") || t("dashboard.no_tracking", "No tracking yet")}</span>
                        </span>
                        <StatusBadge status={s.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-6 text-[13px] text-[#8F8676]">{t("dashboard.no_shipments", "Nothing on the road right now.")}</p>
              )}
            </Card>
          ) : null}
          {summary.top_areas?.length ? (
            <Card>
              <CardHeader title={t("dashboard.top_areas", "Top areas")} icon={<MapPin className="h-4 w-4" />} />
              <ul className="space-y-3.5 p-5">
                {summary.top_areas.map((a) => (
                  <li key={a.name}>
                    <div className="mb-1.5 flex items-center justify-between text-[13px]">
                      <span className="text-[#4A443B]">{a.name}</span>
                      <span className="text-xs text-[#8F8676]">{t("dashboard.area_orders", "{count} orders", { count: a.orders })} · <span className="font-semibold text-[#0B0B0B]">{Math.round(a.share_pct)}%</span></span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F3EBDC]"><div className="h-1.5 rounded-full bg-[#B5893F]" style={{ width: `${Math.min(100, a.share_pct)}%` }} /></div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
        <Card>
          <CardHeader title={t("dashboard.top_products", "Top products")} icon={<Sparkles className="h-4 w-4" />} action={<ViewAll href="/admin/best-sellers" />} />
          {summary.top_products.length ? (
            <ol className="p-2">
              {summary.top_products.map((p, i) => {
                const extra = p as typeof p & { image_url?: string | null; price?: string | null };
                return (
                  <li key={p.product_id}>
                    <Link href={`/admin/products/${p.product_id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[#FBF5EA]/70">
                      <span className="w-5 text-center font-[family-name:var(--font-cms-display)] text-lg text-[#B08D57]">{i + 1}</span>
                      {extra.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={extra.image_url} alt="" className="h-10 w-8 rounded-md object-cover" />
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{p.product_name}</span>
                        <span className="block text-xs text-[#8F8676]">{t("dashboard.units_sold", "{count} sold", { count: p.units })}{extra.price ? ` · ${formatMoney(extra.price)}` : ""}</span>
                      </span>
                      <span className="text-[13px] font-medium">{formatMoney(p.revenue)}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="px-5 py-6 text-[13px] text-[#8F8676]">{t("dashboard.no_sales", "No sales in this period.")}</p>
          )}
        </Card>

        {summary.inventory ? (
          <Card>
            <CardHeader title={t("dashboard.inventory_status", "Inventory status")} icon={<Warehouse className="h-4 w-4" />} action={<ViewAll href="/admin/inventory" />} />
            <div className="p-5">
              <Donut
                centerLabel={t("dashboard.donut.sizes", "sizes")}
                centerValue={String(summary.inventory.in_stock + summary.inventory.low_stock + summary.inventory.out_of_stock)}
                slices={[
                  { label: t("dashboard.stock.in", "In stock"), value: summary.inventory.in_stock, color: "#2F8F5B" },
                  { label: t("dashboard.stock.low", "Low stock"), value: summary.inventory.low_stock, color: "#D69A2D" },
                  { label: t("dashboard.stock.out", "Out of stock"), value: summary.inventory.out_of_stock, color: "#C4473A" },
                ]}
              />
            </div>
          </Card>
        ) : null}

        <Card>
          <CardHeader title={t("dashboard.low_stock_alerts", "Low stock alerts")} icon={<AlertTriangle className="h-4 w-4" />} action={<ViewAll href="/admin/inventory?low_stock=1" />} />
          {summary.low_stock.length ? (
            <ul className="max-h-[280px] overflow-y-auto p-2">
              {summary.low_stock.map((v) => (
                <li key={v.variant_id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px]">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{v.product_name}</span>
                    <span className="block text-xs text-[#8F8676]">{v.variant_name} · {v.sku}</span>
                  </span>
                  <Badge tone={v.available <= 0 ? "red" : "amber"}>{v.available <= 0 ? t("dashboard.stock.out_short", "Out") : t("dashboard.stock.left", "{count} left", { count: v.available })}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-[13px] text-[#8F8676]">{t("dashboard.no_low_stock", "Every size is above its alert level.")}</p>
          )}
        </Card>

        {summary.payment_methods?.length ? (
          <Card>
            <CardHeader title={t("dashboard.payment_methods", "Payment methods")} icon={<CreditCard className="h-4 w-4" />} />
            <div className="p-5">
              <Donut
                centerLabel={t("dashboard.donut.orders", "orders")}
                centerValue={String(summary.payment_methods.reduce((n, m) => n + m.orders, 0))}
                slices={summary.payment_methods.map((m, i) => ({ label: m.label ?? humanize(m.method), value: m.orders, color: ["#B5893F", "#7A5A28", "#D9B66E", "#4A443B"][i % 4] }))}
              />
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
