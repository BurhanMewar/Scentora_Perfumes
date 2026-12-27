"use client";

import type { ReactNode } from "react";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import Select from "@/components/ui/Select";
import Toggle from "../Toggle";
import { Drawer } from "../form";
import { useAppearance } from "./index";
import type { AccentPref, AppearancePrefs, DensityPref, FontPref, GlassPref, SidebarPref, ThemePref } from "./store";

const ACCENTS: { value: AccentPref; label: string; color: string }[] = [
  { value: "gold", label: "Gold", color: "#B08D57" },
  { value: "rose", label: "Rose gold", color: "#B76E79" },
  { value: "champagne", label: "Champagne", color: "#C2A061" },
  { value: "emerald", label: "Emerald", color: "#2F8F6B" },
  { value: "sapphire", label: "Sapphire", color: "#3F6FB5" },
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
  return (
    <div aria-hidden="true" className="cms-canvas relative h-36 overflow-hidden rounded-2xl border border-[#EFE5D2]">
      <span className="cms-blob absolute -left-6 -top-8 h-28 w-28 rounded-full bg-[#E8B64A]/40 blur-2xl" />
      <span className="cms-blob absolute -bottom-10 right-4 h-28 w-32 rounded-full bg-[#E7B9B0]/40 blur-2xl" />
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
            <span className="text-[11px] font-medium text-[#0B0B0B]">Total sales<span className="text-[#B08D57]">.</span></span>
            <span className="font-[family-name:var(--font-cms-display)] text-lg font-semibold text-[#0B0B0B]">KWD 435</span>
            <div className="flex items-end gap-1">
              {[30, 55, 40, 70, 50, 85].map((h, i) => (
                <span key={i} className="w-2 rounded-sm bg-[#B08D57]" style={{ height: h * 0.22 }} />
              ))}
              <span className="ml-auto rounded-lg bg-gradient-to-b from-[#A07A40] to-[#8A6A35] px-2 py-0.5 text-[10px] text-white">Save</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Per-user appearance preferences: apply instantly, persist per staff member. */
export default function AppearancePanel({ onClose }: { onClose: () => void }) {
  const { prefs, set, reset, isDefault } = useAppearance();
  const osReduce = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reduce = prefs.reduceMotion ?? osReduce;
  const pick = <K extends keyof AppearancePrefs>(key: K) => (v: AppearancePrefs[K]) => set({ [key]: v } as Partial<AppearancePrefs>);

  return (
    <Drawer open eyebrow="Your account" title="Appearance" onClose={onClose}>
      <Preview />
      <div>
        <Row label="Theme">
          <Segmented<ThemePref>
            label="Theme"
            value={prefs.theme}
            onChange={pick("theme")}
            options={[
              { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
              { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" /> },
              { value: "system", label: "System", icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
            ]}
          />
        </Row>
        <Row label="Accent colour" hint={ACCENTS.find((a) => a.value === prefs.accent)?.label}>
          <div role="radiogroup" aria-label="Accent colour" className="flex gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={prefs.accent === a.value}
                aria-label={a.label}
                title={a.label}
                onClick={() => set({ accent: a.value })}
                className={`h-8 w-8 rounded-full border-2 transition ${prefs.accent === a.value ? "scale-110 border-white shadow-[0_0_0_2px_var(--cms-accent)]" : "border-white/70 hover:scale-105"}`}
                style={{ background: `linear-gradient(135deg, ${a.color}, ${a.color}cc)` }}
              />
            ))}
          </div>
        </Row>
        <Row label="Transparency" hint="Solid is lighter on older computers.">
          <Segmented<GlassPref> label="Transparency" value={prefs.glass} onChange={pick("glass")} options={[{ value: "solid", label: "Solid" }, { value: "balanced", label: "Balanced" }, { value: "glass", label: "Glass" }]} />
        </Row>
        <Row label="Density" hint="Table row height and card padding.">
          <Segmented<DensityPref> label="Density" value={prefs.density} onChange={pick("density")} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
        </Row>
        <Row label="Sidebar">
          <Select<SidebarPref>
            aria-label="Sidebar"
            size="sm"
            className="w-44"
            value={prefs.sidebar}
            onChange={(v) => v && set({ sidebar: v })}
            options={[
              { value: "expanded", label: "Expanded" },
              { value: "collapsed", label: "Collapsed rail" },
            ]}
            searchable={false}
          />
        </Row>
        <Row label="Font size">
          <Select<FontPref>
            aria-label="Font size"
            size="sm"
            className="w-44"
            value={prefs.font}
            onChange={(v) => v && set({ font: v })}
            options={[
              { value: "small", label: "Small" },
              { value: "default", label: "Default" },
              { value: "large", label: "Large" },
            ]}
            searchable={false}
          />
        </Row>
        <Row label="Reduce motion" hint={prefs.reduceMotion === null ? "Following your system setting." : "Stops the mist animation and transitions."}>
          <Toggle label="Reduce motion" checked={reduce} onChange={(v) => set({ reduceMotion: v })} />
        </Row>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[#EFE5D2] pt-4">
        <button type="button" onClick={reset} disabled={isDefault} className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8A6A35] hover:text-[#0B0B0B] disabled:opacity-40">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset to default
        </button>
        <p className="text-xs text-[#8F8676]">Saved for your account on this browser.</p>
      </div>
    </Drawer>
  );
}
