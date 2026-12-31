"use client";

import { useId } from "react";
import { useAdminT } from "./i18n";

/**
 * Scentub's own illustration: three glass bottles with gold caps on a soft podium, the tall one with an
 * atomizer bulb releasing a drifting champagne mist, plus a few floating petals. Pure inline SVG + CSS
 * keyframes; motion stops under `prefers-reduced-motion`.
 */
export default function PerfumeSprayArt({ className = "", title: titleProp }: { className?: string; title?: string }) {
  const t = useAdminT();
  const title = titleProp ?? t("art.perfume_bottles", "Scentub perfume bottles releasing a soft mist");
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name: string) => `${name}-${uid}`;
  // Mist particles: start at the nozzle (x≈196, y≈92) and drift up-left.
  const mist = [
    { r: 7, dx: -46, dy: -18, d: 0 },
    { r: 10, dx: -78, dy: -34, d: 0.6 },
    { r: 6, dx: -58, dy: -6, d: 1.2 },
    { r: 13, dx: -108, dy: -46, d: 1.8 },
    { r: 8, dx: -92, dy: -14, d: 2.4 },
    { r: 15, dx: -136, dy: -58, d: 3 },
    { r: 5, dx: -40, dy: -30, d: 3.6 },
    { r: 11, dx: -122, dy: -26, d: 4.2 },
  ];

  return (
    <svg viewBox="0 0 420 300" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <linearGradient id={id("glass")} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#F4E7CC" stopOpacity="0.75" />
          <stop offset="1" stopColor="#E3C98F" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={id("liquid")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#F2D9A0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#C99A4B" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={id("gold")} x1="0" x2="1">
          <stop offset="0" stopColor="#8A6A35" />
          <stop offset="0.45" stopColor="#E9D9B6" />
          <stop offset="0.7" stopColor="#B08D57" />
          <stop offset="1" stopColor="#7A5A28" />
        </linearGradient>
        <radialGradient id={id("podium")} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EADBBD" />
        </radialGradient>
        <radialGradient id={id("glow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#E8B64A" stopOpacity="0.35" />
          <stop offset="1" stopColor="#E8B64A" stopOpacity="0" />
        </radialGradient>
        <filter id={id("blur")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <filter id={id("soft")} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <style>{`
        .m-${uid}{animation:mist-${uid} 6s ease-out infinite;transform-box:fill-box;transform-origin:center}
        .p-${uid}{animation:petal-${uid} 9s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
        .s-${uid}{animation:swirl-${uid} 7s ease-in-out infinite}
        @keyframes mist-${uid}{0%{transform:translate(0,0) scale(.3);opacity:0}15%{opacity:.85}100%{transform:translate(var(--dx),var(--dy)) scale(1.6);opacity:0}}
        @keyframes petal-${uid}{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-10px) rotate(18deg)}}
        @keyframes swirl-${uid}{0%,100%{stroke-dashoffset:0;opacity:.55}50%{stroke-dashoffset:-40;opacity:.9}}
        @media (prefers-reduced-motion: reduce){.m-${uid},.p-${uid},.s-${uid}{animation:none}.m-${uid}{opacity:.5;transform:translate(calc(var(--dx)*.6),calc(var(--dy)*.6))}}
        html[data-cms-motion="reduce"] .m-${uid},html[data-cms-motion="reduce"] .p-${uid},html[data-cms-motion="reduce"] .s-${uid}{animation:none!important}
        html[data-cms-motion="reduce"] .m-${uid}{opacity:.5!important;transform:translate(calc(var(--dx)*.6),calc(var(--dy)*.6))}
      `}</style>

      {/* warm glow behind the scene */}
      <ellipse cx="230" cy="150" rx="190" ry="120" fill={`url(#${id("glow")})`} />

      {/* podium */}
      <ellipse cx="236" cy="262" rx="150" ry="20" fill="#C9A86A" opacity="0.25" filter={`url(#${id("soft")})`} />
      <path d="M96 238 h280 v18 a140 18 0 0 1 -280 0 z" fill="#E6D4AF" />
      <ellipse cx="236" cy="238" rx="140" ry="18" fill={`url(#${id("podium")})`} stroke="#E2CFA6" />

      {/* left: round bottle */}
      <g>
        <rect x="128" y="150" width="14" height="14" rx="2" fill={`url(#${id("gold")})`} />
        <rect x="122" y="138" width="26" height="14" rx="4" fill={`url(#${id("gold")})`} />
        <ellipse cx="135" cy="200" rx="34" ry="38" fill={`url(#${id("glass")})`} stroke="#D9C08A" strokeWidth="1.2" />
        <path d="M103 208 a34 30 0 0 0 64 0 z" fill={`url(#${id("liquid")})`} />
        <path d="M112 182 q6 -14 18 -18" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.8" fill="none" />
      </g>

      {/* centre: tall bottle with atomizer */}
      <g>
        {/* atomizer tube + bulb */}
        <path d="M238 102 q38 -6 44 30 q4 26 22 34" stroke="#B08D57" strokeWidth="2.2" fill="none" />
        <ellipse cx="314" cy="176" rx="15" ry="19" fill="#C99A4B" />
        <ellipse cx="309" cy="170" rx="5" ry="7" fill="#F2D9A0" opacity="0.7" />
        <path d="M300 160 q14 -8 28 0" stroke="#7A5A28" strokeWidth="1.5" fill="none" opacity="0.6" />
        {/* neck, collar, nozzle */}
        <rect x="214" y="104" width="24" height="16" rx="2" fill={`url(#${id("gold")})`} />
        <rect x="208" y="86" width="36" height="20" rx="5" fill={`url(#${id("gold")})`} />
        <rect x="196" y="90" width="14" height="6" rx="3" fill="#8A6A35" />
        {/* glass body */}
        <path d="M188 120 h76 q10 0 10 10 v96 q0 12 -12 12 h-72 q-12 0 -12 -12 v-96 q0 -10 10 -10 z" fill={`url(#${id("glass")})`} stroke="#D9C08A" strokeWidth="1.2" />
        <path d="M180 170 h92 v56 q0 12 -12 12 h-68 q-12 0 -12 -12 z" fill={`url(#${id("liquid")})`} />
        <rect x="196" y="128" width="7" height="100" rx="3.5" fill="#FFFFFF" opacity="0.65" />
        {/* label */}
        <rect x="204" y="176" width="44" height="30" rx="3" fill="#FFFDF8" opacity="0.92" stroke="#E2CFA6" />
        <text x="226" y="190" textAnchor="middle" fontSize="7" letterSpacing="2" fill="#8A6A35" fontFamily="serif">SCENTUB</text>
        <line x1="214" x2="238" y1="196" y2="196" stroke="#B08D57" strokeWidth="0.8" />
        <text x="226" y="202" textAnchor="middle" fontSize="4.5" letterSpacing="1" fill="#8F8676" fontFamily="serif">EAU DE PARFUM</text>
      </g>

      {/* right: faceted square bottle */}
      <g>
        <rect x="324" y="168" width="16" height="12" rx="2" fill={`url(#${id("gold")})`} />
        <path d="M316 152 h32 l-4 18 h-24 z" fill={`url(#${id("gold")})`} />
        <path d="M306 180 h52 l6 8 v44 q0 8 -8 8 h-48 q-8 0 -8 -8 v-44 z" fill={`url(#${id("glass")})`} stroke="#D9C08A" strokeWidth="1.2" />
        <path d="M300 204 h64 v28 q0 8 -8 8 h-48 q-8 0 -8 -8 z" fill={`url(#${id("liquid")})`} />
        <path d="M314 188 v40" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* mist plume from the nozzle */}
      <g filter={`url(#${id("blur")})`}>
        {mist.map((p, i) => (
          <circle
            key={i}
            className={`m-${uid}`}
            cx="194"
            cy="93"
            r={p.r}
            fill={i % 2 ? "#E9D9B6" : "#F4E7CC"}
            style={{ animationDelay: `${p.d}s`, ["--dx" as string]: `${p.dx}px`, ["--dy" as string]: `${p.dy}px` }}
          />
        ))}
      </g>
      <path className={`s-${uid}`} d="M188 92 q-30 -24 -62 -14 q-26 8 -40 -10" stroke="#D7B877" strokeWidth="1.4" fill="none" strokeDasharray="4 8" strokeLinecap="round" />
      <path className={`s-${uid}`} d="M186 98 q-36 -4 -60 14 q-18 12 -36 4" stroke="#E9D9B6" strokeWidth="1.2" fill="none" strokeDasharray="3 9" strokeLinecap="round" style={{ animationDelay: "1.5s" }} />
      {[
        [70, 70, 1.6],
        [104, 46, 1.1],
        [150, 58, 1.3],
        [60, 120, 0.9],
      ].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="#E8B64A" opacity="0.75" />
        </g>
      ))}

      {/* floating petals */}
      {[
        { x: 366, y: 92, r: -20, d: 0 },
        { x: 390, y: 136, r: 30, d: 1.5 },
        { x: 84, y: 168, r: 12, d: 3 },
      ].map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}>
          <path className={`p-${uid}`} d="M0 0 q9 -12 18 0 q-9 10 -18 0 z" fill="#F0C9B5" opacity="0.85" style={{ animationDelay: `${p.d}s` }} />
        </g>
      ))}
    </svg>
  );
}

/** A tiny gold sparkle-and-mist accent for empty states, the login page and headers. */
export function MistSparkles({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 48" className={className} aria-hidden="true">
      <defs>
        <filter id="cms-mist-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      <g filter="url(#cms-mist-blur)" opacity="0.75">
        <circle cx="30" cy="28" r="9" fill="#F4E7CC" />
        <circle cx="48" cy="22" r="12" fill="#E9D9B6" />
        <circle cx="66" cy="28" r="8" fill="#F4E7CC" />
      </g>
      <path d="M48 6 L50 14 L58 16 L50 18 L48 26 L46 18 L38 16 L46 14 Z" fill="#E8B64A" />
      <path d="M74 8 L75 12 L79 13 L75 14 L74 18 L73 14 L69 13 L73 12 Z" fill="#B08D57" opacity="0.8" />
      <path d="M20 12 L21 15 L24 16 L21 17 L20 20 L19 17 L16 16 L19 15 Z" fill="#B08D57" opacity="0.7" />
    </svg>
  );
}
