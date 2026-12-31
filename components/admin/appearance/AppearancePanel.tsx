"use client";

import type { ReactNode } from "react";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import Select from "@/components/ui/Select";
import Toggle from "../Toggle";
import { type Msg, msg, tm, useAdminT } from "../i18n";
import { Drawer } from "../form";
import { useAppearance } from "./index";
import type { AccentPref, AppearancePrefs, DensityPref, FontPref, GlassPref, SidebarPref, ThemePref } from "./store";

/** Option labels, shared with the profile page's appearance summary. */
export const APPEARANCE_LABELS = {
  theme: { light: msg("appearance.theme.light", "Light"), dark: msg("appearance.theme.dark", "Dark"), system: msg("appearance.theme.system", "System") } satisfies Record<ThemePref, Msg>,
  accent: {
    gold: msg("appearance.accent.gold", "Gold"),
    rose: msg("appearance.accent.rose", "Rose gold"),
    champagne: msg("appearance.accent.champagne", "Champagne"),
    emerald: msg("appearance.accent.emerald", "Emerald"),
    sapphire: msg("appearance.accent.sapphire", "Sapphire"),
  } satisfies Record<AccentPref, Msg>,
  glass: { solid: msg("appearance.glass.solid", "Solid"), balanced: msg("appearance.glass.balanced", "Balanced"), glass: msg("appearance.glass.glass", "Glass") } satisfies Record<GlassPref, Msg>,
  density: { comfortable: msg("appearance.density.comfortable", "Comfortable"), compact: msg("appearance.density.compact", "Compact") } satisfies Record<DensityPref, Msg>,
};

const ACCENTS: { value: AccentPref; color: string }[] = [
  { value: "gold", color: "#B08D57" },
  { value: "rose", color: "#B76E79" },
  { value: "champagne", color: "#C2A061" },
  { value: "emerald", color: "#2F8F6B" },
  { value: "sapphire", color: "#3F6FB5" },
];

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE5D2] py-3.5 first:border-0">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#0B0B0B]">{label}</p>
        {hint ? <p className="text-xs text-[#8F8676]">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** Segmented control (radio group) for short option lists. */
function Segmented<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: { value: V; label: string; icon?: ReactNode }[]; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-[#E2D6BF] bg-white/70 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${value === o.value ? "bg-[#F6EEDD] text-[#8A6A35] shadow-sm" : "text-[#5E5A52] hover:text-[#0B0B0B]"}`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Live miniature of the console with the current preferences. */
function Preview() {
  const t = useAdminT();
  return (
    <div aria-hidden="true" className="cms-canvas relative h-36 overflow-hidden rounded-2xl border border-[#EFE5D2]">
      <span className="cms-blob absolute -start-6 -top-8 h-28 w-28 rounded-full bg-[#E8B64A]/40 blur-2xl" />
      <span className="cms-blob absolute -bottom-10 end-4 h-28 w-32 rounded-full bg-[#E7B9B0]/40 blur-2xl" />
      <div className="relative flex h-full gap-2 p-2.5">
        <div className="cms-glass flex w-16 flex-col gap-1.5 rounded-xl p-2">
          <span className="h-4 w-4 rounded-full bg-gradient-to-br from-[#E9D9B6] to-[#8A6A35]" />
          <span className="mt-1 h-3 rounded-md bg-[#F6EEDD]" />
          <span className="h-2 rounded bg-[#F3EBDC]" />
          <span className="h-2 rounded bg-[#F3EBDC]" />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div className="cms-glass flex h-7 items-center gap-2 rounded-xl px-2">
            <span className="h-3 flex-1 rounded bg-white/80" />
            <span className="h-4 w-4 rounded-md bg-[#F6EEDD]" />
          </div>
          <div className="cms-glass flex flex-1 flex-col justify-between rounded-xl p-2.5">
            <span className="text-[11px] font-medium text-[#0B0B0B]">{t("appearance.preview.total_sales", "Total sales")}<span className="text-[#B08D57]">.</span></span>
            <span className="font-[family-name:var(--font-cms-display)] text-lg font-semibold text-[#0B0B0B]">KWD 435</span>
            <div className="flex items-end gap-1">
              {[30, 55, 40, 70, 50, 85].map((h, i) => (
                <span key={i} className="w-2 rounded-sm bg-[#B08D57]" style={{ height: h * 0.22 }} />
              ))}
              <span className="ms-auto rounded-lg bg-gradient-to-b from-[#A07A40] to-[#8A6A35] px-2 py-0.5 text-[10px] text-white">{t("common.save", "Save")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Per-user appearance preferences: apply instantly, persist per staff member. */
export default function AppearancePanel({ onClose }: { onClose: () => void }) {
  const t = useAdminT();
  const { prefs, set, reset, isDefault } = useAppearance();
  const L = APPEARANCE_LABELS;
  const osReduce = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reduce = prefs.reduceMotion ?? osReduce;
  const pick = <K extends keyof AppearancePrefs>(key: K) => (v: AppearancePrefs[K]) => set({ [key]: v } as Partial<AppearancePrefs>);

  return (
    <Drawer open eyebrow={t("appearance.eyebrow", "Your account")} title={t("appearance.title", "Appearance")} onClose={onClose}>
      <Preview />
      <div>
        <Row label={t("appearance.theme_label", "Theme")}>
          <Segmented<ThemePref>
            label={t("appearance.theme_label", "Theme")}
            value={prefs.theme}
            onChange={pick("theme")}
            options={[
              { value: "light", label: tm(t, L.theme.light), icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
              { value: "dark", label: tm(t, L.theme.dark), icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" /> },
              { value: "system", label: tm(t, L.theme.system), icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
            ]}
          />
        </Row>
        <Row label={t("appearance.accent_label", "Accent colour")} hint={L.accent[prefs.accent] ? tm(t, L.accent[prefs.accent]) : undefined}>
          <div role="radiogroup" aria-label={t("appearance.accent_label", "Accent colour")} className="flex gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={prefs.accent === a.value}
                aria-label={tm(t, L.accent[a.value])}
                title={tm(t, L.accent[a.value])}
                onClick={() => set({ accent: a.value })}
                className={`h-8 w-8 rounded-full border-2 transition ${prefs.accent === a.value ? "scale-110 border-white shadow-[0_0_0_2px_var(--cms-accent)]" : "border-white/70 hover:scale-105"}`}
                style={{ background: `linear-gradient(135deg, ${a.color}, ${a.color}cc)` }}
              />
            ))}
          </div>
        </Row>
        <Row label={t("appearance.transparency", "Transparency")} hint={t("appearance.transparency_hint", "Solid is lighter on older computers.")}>
          <Segmented<GlassPref> label={t("appearance.transparency", "Transparency")} value={prefs.glass} onChange={pick("glass")} options={[{ value: "solid", label: tm(t, L.glass.solid) }, { value: "balanced", label: tm(t, L.glass.balanced) }, { value: "glass", label: tm(t, L.glass.glass) }]} />
        </Row>
        <Row label={t("appearance.density_label", "Density")} hint={t("appearance.density_hint", "Table row height and card padding.")}>
          <Segmented<DensityPref> label={t("appearance.density_label", "Density")} value={prefs.density} onChange={pick("density")} options={[{ value: "comfortable", label: tm(t, L.density.comfortable) }, { value: "compact", label: tm(t, L.density.compact) }]} />
        </Row>
        <Row label={t("appearance.sidebar_label", "Sidebar")}>
          <Select<SidebarPref>
            aria-label={t("appearance.sidebar_label", "Sidebar")}
            size="sm"
            className="w-44"
            value={prefs.sidebar}
            onChange={(v) => v && set({ sidebar: v })}
            options={[
              { value: "expanded", label: t("appearance.sidebar.expanded", "Expanded") },
              { value: "collapsed", label: t("appearance.sidebar.collapsed", "Collapsed rail") },
            ]}
            searchable={false}
          />
        </Row>
        <Row label={t("appearance.font_size", "Font size")}>
          <Select<FontPref>
            aria-label={t("appearance.font_size", "Font size")}
            size="sm"
            className="w-44"
            value={prefs.font}
            onChange={(v) => v && set({ font: v })}
            options={[
              { value: "small", label: t("appearance.font.small", "Small") },
              { value: "default", label: t("appearance.font.default", "Default") },
              { value: "large", label: t("appearance.font.large", "Large") },
            ]}
            searchable={false}
          />
        </Row>
        <Row label={t("appearance.reduce_motion", "Reduce motion")} hint={prefs.reduceMotion === null ? t("appearance.reduce_motion_system", "Following your system setting.") : t("appearance.reduce_motion_hint", "Stops the mist animation and transitions.")}>
          <Toggle label={t("appearance.reduce_motion", "Reduce motion")} checked={reduce} onChange={(v) => set({ reduceMotion: v })} />
        </Row>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[#EFE5D2] pt-4">
        <button type="button" onClick={reset} disabled={isDefault} className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8A6A35] hover:text-[#0B0B0B] disabled:opacity-40">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t("appearance.reset", "Reset to default")}
        </button>
        <p className="text-xs text-[#8F8676]">{t("appearance.saved_note", "Saved for your account on this browser.")}</p>
      </div>
    </Drawer>
  );
}
