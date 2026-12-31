"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { adminLocale, useAdminI18n } from "./i18n";

/** Hand-rolled SVG charts for the dashboard (no chart dependency). Colours validated against the ivory surface. */
export const CHART = {
  /** Follows the CMS accent preference (CSS variable; applied through `style`, which SVG attributes can't do). */
  current: "var(--cms-chart, #B5893F)",
  currentFill: "color-mix(in srgb, var(--cms-chart, #B5893F) 16%, transparent)",
  previous: "#9A9182",
  grid: "var(--cms-line, #F1E8D6)",
  axis: "var(--cms-line-strong, #E2D6BF)",
  text: "#8F8676",
};

function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(Math.round(e.contentRect.width), 160)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(value: number) {
  if (value <= 0) return 4;
  const raw = value / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return step * 4;
}

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n % 1000 ? 1 : 0)}k` : String(Number(n.toFixed(2))));
const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(adminLocale(), opts);

export interface TrendPoint {
  date: string;
  current: number;
  previous?: number;
  orders?: number;
}

/**
 * This period (gold area) vs the previous one (dashed line), crosshair + tooltip on hover.
 * The plot stays left-to-right in Arabic too (time runs left → right on the axis); legend and tooltip text follow the UI direction.
 */
export function AreaTrend({ points, format, height = 220 }: { points: TrendPoint[]; format: (n: number) => string; height?: number }) {
  const { t, dir } = useAdminI18n();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [hover, setHover] = useState<number | null>(null);
  const hasPrevious = points.some((p) => p.previous !== undefined);
  const max = niceMax(Math.max(0, ...points.map((p) => Math.max(p.current, p.previous ?? 0))));
  const pad = { top: 14, right: 26, bottom: 26, left: 44 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (points.length <= 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => pad.top + h - (v / max) * h;
  const line = (key: "current" | "previous") =>
    points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[key] ?? 0).toFixed(1)}`).join(" ");
  const area = `${line("current")} L${x(points.length - 1)},${pad.top + h} L${x(0)},${pad.top + h} Z`;
  const step = Math.max(1, Math.ceil(points.length / 6));
  const active = hover !== null ? points[hover] : null;

  return (
    <div ref={ref} className="relative">
      {hasPrevious ? (
        <div className="mb-2 flex items-center gap-4 text-xs text-[#5E5A52]">
          <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm" style={{ background: CHART.current }} aria-hidden="true" />{t("dashboard.chart.this_period", "This period")}</span>
          <span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: CHART.previous }} aria-hidden="true" />{t("dashboard.chart.previous_period", "Previous period")}</span>
        </div>
      ) : null}
      <div dir="ltr" className="relative">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={t("dashboard.revenue_trend", "Revenue trend")}
        className="block touch-none"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const rel = (e.clientX - r.left - pad.left) / w;
          setHover(Math.min(points.length - 1, Math.max(0, Math.round(rel * (points.length - 1)))));
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (max / 4) * i;
          return (
            <g key={i}>
              <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} style={{ stroke: i ? CHART.grid : CHART.axis }} />
              <text x={pad.left - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={10} fill={CHART.text}>{compact(v)}</text>
            </g>
          );
        })}
        <path d={area} style={{ fill: CHART.currentFill }} />
        {hasPrevious ? <path d={line("previous")} fill="none" stroke={CHART.previous} strokeWidth={1.5} strokeDasharray="4 4" /> : null}
        <path d={line("current")} fill="none" style={{ stroke: CHART.current }} strokeWidth={2} strokeLinejoin="round" />
        {points.map((p, i) =>
          (points.length - 1 - i) % step === 0 ? (
            <text key={p.date} x={x(i)} y={height - 8} textAnchor="middle" fontSize={10} fill={CHART.text}>{dayLabel(p.date, { day: "numeric", month: "short" })}</text>
          ) : null,
        )}
        {active && hover !== null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + h} style={{ stroke: CHART.axis }} />
            <circle cx={x(hover)} cy={y(active.current)} r={4.5} style={{ fill: CHART.current }} stroke="#fff" strokeWidth={2} />
          </g>
        ) : null}
      </svg>
      {active && hover !== null ? (
        <div dir={dir} className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl border border-[#EFE5D2] bg-white px-3 py-2 text-start text-xs shadow-lg" style={{ left: Math.min(Math.max(x(hover), 70), width - 70), top: 4 }}>
          <p className="font-medium text-[#0B0B0B]">{dayLabel(active.date, { weekday: "short", day: "numeric", month: "short" })}</p>
          <p className="text-[#2A2620]">{format(active.current)}</p>
          {active.previous !== undefined ? <p className="text-[#7A7266]">{t("dashboard.chart.previous_value", "Previous: {value}", { value: format(active.previous) })}</p> : null}
          {active.orders !== undefined ? <p className="text-[#7A7266]">{active.orders === 1 ? t("dashboard.chart.one_order", "1 order") : t("dashboard.chart.orders", "{count} orders", { count: active.orders })}</p> : null}
        </div>
      ) : null}
      </div>
    </div>
  );
}

/** Thin bars for a KPI card (no axes). */
export function SparkBars({ values, height = 44 }: { values: number[]; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>(200);
  const max = Math.max(...values, 0) || 1;
  const slot = width / Math.max(values.length, 1);
  const bw = Math.max(Math.min(slot - 2, 8), 1.5);
  return (
    <div ref={ref} aria-hidden="true">
      <svg width={width} height={height} className="block">
        {values.map((v, i) => {
          const bh = Math.max((v / max) * (height - 2), v > 0 ? 3 : 1.5);
          return <rect key={i} x={i * slot + (slot - bw) / 2} y={height - bh} width={bw} height={bh} rx={Math.min(2, bw / 2)} style={{ fill: v > 0 ? CHART.current : "var(--cms-track, #EADFC9)" }} />;
        })}
      </svg>
    </div>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

/** Donut with a 2px surface gap between slices, total in the middle and a legend with values. */
export function Donut({ slices, centerLabel, centerValue, size = 132 }: { slices: DonutSlice[]; centerLabel: string; centerValue: string; size?: number }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const arcs = useMemo(() => {
    const gap = slices.filter((x) => x.value).length > 1 ? 2 : 0;
    const lengths = slices.map((s) => (total ? (s.value / total) * c : 0));
    // Each slice starts where the previous ones end (prefix sums, no mutation).
    return slices.map((s, i) => ({ ...s, len: Math.max(lengths[i] - gap, 0), offset: lengths.slice(0, i).reduce((a, b) => a + b, 0) }));
  }, [slices, total, c]);

  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${centerLabel}: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`} className="shrink-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "var(--cms-track, #F1E8D6)" }} strokeWidth={14} />
        {total
          ? arcs.map((a) => (
              <circle
                key={a.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={a.color}
                strokeWidth={14}
                strokeDasharray={`${a.len} ${c - a.len}`}
                strokeDashoffset={-a.offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              >
                <title>{`${a.label}: ${a.value}`}</title>
              </circle>
            ))
          : null}
        <text x="50%" y="47%" textAnchor="middle" fontSize={18} fontWeight={600} style={{ fill: "var(--cms-ink, #0B0B0B)" }}>{centerValue}</text>
        <text x="50%" y="62%" textAnchor="middle" fontSize={10} fill={CHART.text}>{centerLabel}</text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-2 text-[13px]">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden="true" />
            <span className="flex-1 truncate text-[#4A443B]">{s.label}</span>
            <span className="font-medium text-[#0B0B0B]">{s.value.toLocaleString("en-GB")}</span>
            <span className="w-10 text-end text-xs text-[#8F8676]">{total ? `${Math.round((s.value / total) * 100)}%` : "—"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
