/**
 * Full-screen Scentub loader: a perfume bottle filling with gold, mist drifting from the atomizer,
 * the wordmark and a shimmer bar. Used while the CMS session is being checked.
 * Animations are pure CSS and switch off under prefers-reduced-motion or the CMS "Reduce motion" preference;
 * accent and dark theme follow the admin appearance variables (--cms-accent…), with gold fallbacks.
 */
export default function BrandLoader({ label = "Preparing your console", subtitle = "Admin console" }: { label?: string; subtitle?: string }) {
  return (
    <div role="status" aria-live="polite" className="sc-loader relative flex flex-col items-center text-center">
      <style>{LOADER_CSS}</style>

      <div className="relative h-[170px] w-[150px]">
        {/* soft halo */}
        <span className="sc-halo absolute left-1/2 top-[58%] h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,182,74,0.35),rgba(176,141,87,0.08)_60%,transparent_72%)] blur-md" aria-hidden="true" />

        {/* mist puffs from the nozzle */}
        <span aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sc-mist absolute left-[34px] top-[38px] h-3 w-3 rounded-full bg-[#E9D9B6]" style={{ animationDelay: `${i * 0.38}s` }} />
          ))}
        </span>

        <svg viewBox="0 0 150 170" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="sc-glass" x1="0" x2="1">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="0.5" stopColor="#FBF7EF" stopOpacity="0.55" />
              <stop offset="1" stopColor="#EFE5D2" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="sc-liquid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F2C96B" />
              <stop offset="1" stopColor="#B08D57" style={{ stopColor: "var(--cms-accent, #B08D57)" }} />
            </linearGradient>
            <linearGradient id="sc-cap" x1="0" x2="1">
              <stop offset="0" stopColor="#8A6A35" style={{ stopColor: "var(--cms-accent-strong, #8A6A35)" }} />
              <stop offset="0.45" stopColor="#E9D9B6" />
              <stop offset="1" stopColor="#8A6A35" style={{ stopColor: "var(--cms-accent-strong, #8A6A35)" }} />
            </linearGradient>
            <clipPath id="sc-body">
              <rect x="42" y="66" width="76" height="92" rx="16" />
            </clipPath>
          </defs>

          {/* atomizer tube + bulb */}
          <path d="M66 46 C 52 46, 46 40, 40 40" fill="none" stroke="#B08D57" strokeWidth="2" strokeLinecap="round" style={{ stroke: "var(--cms-accent, #B08D57)" }} />
          <circle cx="36" cy="40" r="4" fill="#B08D57" style={{ fill: "var(--cms-accent, #B08D57)" }} />

          {/* cap and neck */}
          <rect x="64" y="30" width="32" height="22" rx="5" fill="url(#sc-cap)" />
          <rect x="70" y="52" width="20" height="14" rx="3" fill="#D8C49A" />

          {/* liquid (rises) */}
          <g clipPath="url(#sc-body)">
            <g className="sc-fill">
              <path className="sc-wave" d="M0 0 Q 18 -6 37 0 T 75 0 T 112 0 T 150 0 T 187 0 T 225 0 V 120 H 0 Z" fill="url(#sc-liquid)" opacity="0.92" />
            </g>
          </g>

          {/* glass body on top for the sheen */}
          <rect x="42" y="66" width="76" height="92" rx="16" fill="url(#sc-glass)" fillOpacity="0.35" stroke="#B08D57" strokeOpacity="0.55" strokeWidth="1.5" style={{ stroke: "var(--cms-accent, #B08D57)" }} />
          <rect x="50" y="74" width="7" height="62" rx="3.5" fill="#FFFFFF" opacity="0.55" />

          {/* label */}
          <rect x="62" y="102" width="36" height="22" rx="2" fill="#FBF7EF" fillOpacity="0.85" stroke="#B08D57" strokeOpacity="0.5" />
          <text x="80" y="117" textAnchor="middle" fontFamily="Georgia, serif" fontSize="12" fill="#8A6A35" style={{ fill: "var(--cms-accent-strong, #8A6A35)" }}>
            S
          </text>
        </svg>
      </div>

      <p className="mt-4 font-[family-name:var(--font-cms-display)] text-[26px] tracking-[0.42em] text-[#0B0B0B]">SCENTUB</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.42em] text-[#8A6A35]">{subtitle}</p>

      <span className="relative mt-6 block h-[2px] w-44 overflow-hidden rounded-full bg-[#EFE5D2]" aria-hidden="true">
        <span className="sc-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#B08D57] to-transparent" />
      </span>
      <p className="mt-4 text-[12px] tracking-[0.04em] text-[#5E5A52]">
        {label}
        <span className="sc-dots" aria-hidden="true" />
      </p>
    </div>
  );
}

const LOADER_CSS = `
.sc-loader .sc-fill { animation: sc-fill 2.8s cubic-bezier(.45,.05,.35,1) infinite; transform: translateY(158px); }
.sc-loader .sc-wave { animation: sc-wave 1.6s linear infinite; }
.sc-loader .sc-mist { opacity: 0; filter: blur(3px); animation: sc-mist 1.9s ease-out infinite; }
.sc-loader .sc-halo { animation: sc-halo 2.8s ease-in-out infinite; }
.sc-loader .sc-bar { animation: sc-bar 1.4s ease-in-out infinite; }
.sc-loader .sc-dots::after { content: "…"; display: inline-block; width: 1.2em; text-align: left; animation: sc-dots 1.2s steps(4) infinite; overflow: hidden; vertical-align: bottom; }
@keyframes sc-fill { 0% { transform: translateY(158px); } 70%, 82% { transform: translateY(84px); } 100% { transform: translateY(158px); } }
@keyframes sc-wave { from { transform: translateX(0); } to { transform: translateX(-75px); } }
@keyframes sc-mist {
  0% { opacity: 0; transform: translate(0, 0) scale(.4); }
  20% { opacity: .9; }
  100% { opacity: 0; transform: translate(-34px, -30px) scale(2.6); }
}
@keyframes sc-halo { 0%, 100% { opacity: .55; transform: translate(-50%, -50%) scale(.92); } 50% { opacity: 1; transform: translate(-50%, -50%) scale(1.06); } }
@keyframes sc-bar { 0% { transform: translateX(-110%); } 100% { transform: translateX(330%); } }
@keyframes sc-dots { from { width: 0; } to { width: 1.2em; } }
html[data-cms-theme="dark"] .sc-loader .sc-label { fill: #2A231A; }
@media (prefers-reduced-motion: reduce) {
  .sc-loader .sc-fill { animation: none; transform: translateY(96px); }
  .sc-loader .sc-wave, .sc-loader .sc-mist, .sc-loader .sc-halo, .sc-loader .sc-bar, .sc-loader .sc-dots::after { animation: none; }
  .sc-loader .sc-mist { opacity: 0; }
}
html[data-cms-motion="reduce"] .sc-loader .sc-fill { animation: none !important; transform: translateY(96px); }
html[data-cms-motion="reduce"] .sc-loader .sc-wave, html[data-cms-motion="reduce"] .sc-loader .sc-mist, html[data-cms-motion="reduce"] .sc-loader .sc-halo, html[data-cms-motion="reduce"] .sc-loader .sc-bar, html[data-cms-motion="reduce"] .sc-loader .sc-dots::after { animation: none !important; }
html[data-cms-motion="reduce"] .sc-loader .sc-mist { opacity: 0; }
`;
