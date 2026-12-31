"use client";

import { useT } from "@/i18n/I18nProvider";

/**
 * Compact Scentub loader for in-page loading states (tables, panels, lists) on the storefront
 * and in the admin: a small perfume bottle whose atomizer releases gold mist, a filling liquid,
 * a shimmering label and three pulsing drops. Pure CSS; motion stops under prefers-reduced-motion.
 * For full-screen loading use components/admin/BrandLoader.
 */
export default function ScentLoader({
  label,
  size = "md",
  className = "",
}: {
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const t = useT("storefront");
  const small = size === "sm";
  return (
    <div role="status" aria-live="polite" className={`sl-root flex flex-col items-center justify-center ${small ? "gap-2 py-6" : "gap-3 py-14"} ${className}`}>
      <style>{CSS}</style>
      <span className={`relative block ${small ? "h-10 w-10" : "h-14 w-14"}`} aria-hidden="true">
        <span className="sl-glow absolute inset-0 rounded-full" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="sl-mist absolute left-[18%] top-[14%] h-2 w-2 rounded-full" style={{ animationDelay: `${i * 0.45}s` }} />
        ))}
        <svg viewBox="0 0 56 56" className="relative h-full w-full">
          <defs>
            <clipPath id="sl-body">
              <rect x="16" y="22" width="24" height="28" rx="6" />
            </clipPath>
          </defs>
          <path d="M24 15 C 19 15, 16 13, 13 13" fill="none" stroke="var(--sl-accent)" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="11.5" cy="13" r="2" fill="var(--sl-accent)" />
          <rect x="23" y="9" width="10" height="8" rx="2" fill="var(--sl-accent)" />
          <rect x="25" y="17" width="6" height="5" rx="1" fill="var(--sl-accent-soft)" />
          <g clipPath="url(#sl-body)">
            <rect className="sl-fill" x="10" y="22" width="36" height="30" fill="var(--sl-accent)" opacity="0.85" />
          </g>
          <rect x="16" y="22" width="24" height="28" rx="6" fill="#FFFFFF" fillOpacity="0.25" stroke="var(--sl-accent)" strokeOpacity="0.6" strokeWidth="1.2" />
          <rect x="19.5" y="25.5" width="2.5" height="18" rx="1.25" fill="#FFFFFF" opacity="0.6" />
        </svg>
      </span>
      <span className={`flex items-center gap-2 ${small ? "text-[11px]" : "text-[12px]"} uppercase tracking-[0.28em]`}>
        <span className="sl-label">{label ?? t("common.loading", "Loading")}</span>
        <span className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="sl-drop h-1 w-1 rounded-full" style={{ animationDelay: `${i * 0.18}s` }} />
          ))}
        </span>
      </span>
    </div>
  );
}

const CSS = `
.sl-root { --sl-accent: var(--cms-accent, #B08D57); --sl-accent-soft: var(--cms-accent-soft-light, #E9D9B6); color: var(--cms-muted, #6B6458); }
.sl-root .sl-glow { background: radial-gradient(circle, color-mix(in srgb, var(--sl-accent) 30%, transparent), transparent 68%); animation: sl-glow 2.4s ease-in-out infinite; }
.sl-root .sl-mist { background: var(--sl-accent-soft); opacity: 0; filter: blur(2px); animation: sl-mist 1.35s ease-out infinite; }
.sl-root .sl-fill { transform: translateY(28px); animation: sl-fill 2.4s cubic-bezier(.45,.05,.35,1) infinite; }
.sl-root .sl-drop { background: var(--sl-accent); animation: sl-drop 1.1s ease-in-out infinite; }
.sl-root .sl-label { background: linear-gradient(90deg, currentColor 0%, currentColor 35%, var(--sl-accent) 50%, currentColor 65%, currentColor 100%); background-size: 220% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: sl-shine 2.2s linear infinite; }
@keyframes sl-fill { 0% { transform: translateY(28px); } 70%, 82% { transform: translateY(9px); } 100% { transform: translateY(28px); } }
@keyframes sl-mist { 0% { opacity: 0; transform: translate(0,0) scale(.4); } 25% { opacity: .95; } 100% { opacity: 0; transform: translate(-12px,-10px) scale(2.4); } }
@keyframes sl-glow { 0%,100% { opacity: .5; transform: scale(.9); } 50% { opacity: 1; transform: scale(1.08); } }
@keyframes sl-drop { 0%,100% { opacity: .25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }
@keyframes sl-shine { from { background-position: 120% 0; } to { background-position: -120% 0; } }
@media (prefers-reduced-motion: reduce) {
  .sl-root .sl-glow, .sl-root .sl-mist, .sl-root .sl-fill, .sl-root .sl-drop, .sl-root .sl-label { animation: none; }
  .sl-root .sl-fill { transform: translateY(14px); }
  .sl-root .sl-label { color: inherit; background: none; }
}
`;
