/**
 * Admin appearance stylesheet. Theme tokens live as CSS variables on <html data-cms-ui>; the remap rules
 * below point the console's colour utilities (text-[#0B0B0B], bg-[#F6EEDD], border-[#EFE5D2]…) at those
 * variables, so Light/Dark, the accent colour, transparency, density and font size apply everywhere —
 * including portalled popups such as the shared Select — without touching every component.
 *
 * New shared tokens for other admin areas (e.g. the page builder): use `cms-glass` for floating surfaces,
 * and the variables --cms-ink, --cms-text, --cms-muted, --cms-subtle, --cms-line, --cms-accent,
 * --cms-accent-strong, --cms-accent-text, --cms-accent-soft, --cms-chart, --cms-field, --cms-hover.
 */

const ROOT = "html[data-cms-ui]";
const AR = 'html[lang="ar"][data-cms-ui]';
const esc = (cls: string) => `.${cls.replace(/([[\]#/:.%(),])/g, "\\$1")}`;

type Rule = [classes: string[], declarations: string, variant?: "hover" | "focus" | "focus-within" | "group-hover"];

const RULES: Rule[] = [
  // text
  [["text-[#0B0B0B]", "text-ink"], "color: var(--cms-ink)"],
  [["text-[#2A2620]"], "color: var(--cms-text)"],
  [["text-[#4A443B]"], "color: var(--cms-text-2)"],
  [["text-[#5E5A52]", "text-[#6B6458]"], "color: var(--cms-muted)"],
  [["text-[#8F8676]", "text-[#7A7266]", "text-[#9A9182]", "text-[#A39A8A]", "text-[#B5AC9C]", "text-[#C9BFAC]", "text-[#A39A88]", "text-[#C9BDA6]"], "color: var(--cms-subtle)"],
  [["text-[#8A6A35]", "text-[#7A5A28]"], "color: var(--cms-accent-text)"],
  [["text-[#B08D57]"], "color: var(--cms-accent)"],
  [["text-[#0B0B0B]"], "color: var(--cms-ink)", "hover"],
  [["text-[#8A6A35]"], "color: var(--cms-accent-text)", "hover"],
  [["text-[#8A6A35]"], "color: var(--cms-accent-text)", "group-hover"],
  // surfaces
  [["bg-white", "bg-white/80", "bg-white/85", "bg-white/95"], "background-color: var(--cms-field)"],
  [["bg-white/60", "bg-white/65", "bg-white/70", "bg-white/75"], "background-color: var(--cms-field-soft)"],
  [["bg-white"], "background-color: var(--cms-field-strong)", "focus"],
  [["bg-white"], "background-color: var(--cms-field-strong)", "focus-within"],
  [["bg-[#FBF7EF]", "bg-[#FBF8F2]", "bg-[#FDFBF7]", "bg-[#FBF7EF]/80", "bg-[#FBF7EF]/90", "bg-[#FBF8F2]/60"], "background-color: var(--cms-surface-2)"],
  [["bg-[#FFFDF8]"], "background-color: var(--cms-modal)"],
  [["bg-[#FBF5EA]", "bg-[#FBF5EA]/70", "bg-[#FDFBF7]"], "background-color: var(--cms-hover)", "hover"],
  [["bg-[#F6EEDD]"], "background-color: var(--cms-accent-soft)"],
  [["bg-[#F6EEDD]"], "background-color: var(--cms-accent-soft)", "hover"],
  [["bg-[#F3EBDC]", "bg-[#F3EDE1]", "bg-[#F1E8D6]", "bg-[#EADFC9]", "bg-[#F7F3EA]"], "background-color: var(--cms-track)"],
  [["bg-[#B08D57]", "bg-[#B5893F]"], "background-color: var(--cms-accent)"],
  // borders
  [["border-[#EFE5D2]", "border-[#ECE4D4]", "border-[#F3EBDC]", "border-[#F1EBDF]", "border-[#F1E8D6]", "border-[#F7F3EA]"], "border-color: var(--cms-line)"],
  [["border-[#E2D6BF]", "border-[#D9CFBC]", "border-[#D9C08A]", "border-[#E9D9B6]"], "border-color: var(--cms-line-strong)"],
  [["divide-[#F1E8D6]", "divide-[#ECE4D4]"], "border-color: var(--cms-line)"],
  [["border-[#B08D57]"], "border-color: var(--cms-accent)"],
  [["border-[#B08D57]", "border-[#D9C08A]"], "border-color: var(--cms-accent)", "hover"],
  [["border-[#B08D57]"], "border-color: var(--cms-accent)", "focus"],
  [["border-[#B08D57]"], "border-color: var(--cms-accent)", "focus-within"],
  [["ring-[#F6EEDD]"], "--tw-ring-color: var(--cms-accent-soft)"],
  // accent gradients (buttons, avatar)
  [["from-[#A07A40]", "from-[#E9D9B6]"], "--tw-gradient-from: var(--cms-accent-from)"],
  [["to-[#8A6A35]"], "--tw-gradient-to: var(--cms-accent-strong)"],
  [["via-[#C9A86A]"], "--tw-gradient-via: var(--cms-accent)"],
  [["from-[#8A6A35]"], "--tw-gradient-from: var(--cms-accent-strong)", "hover"],
  [["to-[#76592B]"], "--tw-gradient-to: var(--cms-accent-strong)", "hover"],
  [["accent-[#8A6A35]", "accent-[#0B0B0B]"], "accent-color: var(--cms-accent-strong)"],
];

function selectorFor(cls: string, variant?: Rule[2]) {
  const base = esc(variant ? `${variant}:${cls}` : cls);
  if (!variant) return `${ROOT} ${base}`;
  if (variant === "group-hover") return `${ROOT} .group\\/item:hover ${base}, ${ROOT} .group:hover ${base}`;
  return `${ROOT} ${base}:${variant}`;
}

// Every rule also matches the lower-case spelling of its hex (e.g. border-[#ece4d4]), which some panels use.
const withLowercase = (classes: string[]) => [...new Set(classes.flatMap((c) => [c, c.toLowerCase()]))];
const remap = RULES.map(([classes, decl, variant]) => `${withLowercase(classes).map((c) => selectorFor(c, variant)).join(",\n")} { ${decl} }`).join("\n");

// Fixed font sizes used across the console, scaled by the Font size preference.
const FONT_SIZES: [string, number][] = [
  ["text-[10px]", 10],
  ["text-[11px]", 11],
  ["text-xs", 12],
  ["text-[12px]", 12],
  ["text-[13px]", 13],
  ["text-sm", 14],
  ["text-[14px]", 14],
];
const fonts = FONT_SIZES.map(([c, px]) => `${ROOT}[data-cms-font] ${esc(c)} { font-size: calc(${px}px * var(--cms-fs)) }`).join("\n");

const ACCENTS = {
  gold: { a: "#B08D57", strong: "#8A6A35", from: "#A07A40", soft: "#F6EEDD", chart: "#B5893F", textDark: "#E2C48E" },
  rose: { a: "#B76E79", strong: "#8E4B57", from: "#A85E6A", soft: "#F8E6E6", chart: "#B76E79", textDark: "#EBB2BA" },
  champagne: { a: "#C2A061", strong: "#7E6332", from: "#B08F52", soft: "#F5ECDA", chart: "#B8955A", textDark: "#E6D2A6" },
  emerald: { a: "#2F8F6B", strong: "#1F6B4F", from: "#2A7F5F", soft: "#E2F3EC", chart: "#2F8F6B", textDark: "#8FD3B6" },
  sapphire: { a: "#3F6FB5", strong: "#2C4F86", from: "#3A64A4", soft: "#E6EEF9", chart: "#3F6FB5", textDark: "#A9C4EE" },
};

const accentCss = Object.entries(ACCENTS)
  .map(
    ([name, c]) => `${ROOT}[data-cms-accent="${name}"] { --cms-accent: ${c.a}; --cms-accent-strong: ${c.strong}; --cms-accent-from: ${c.from}; --cms-accent-soft-light: ${c.soft}; --cms-chart: ${c.chart}; --cms-accent-text-light: ${c.strong}; --cms-accent-text-dark: ${c.textDark}; }`,
  )
  .join("\n");

export const APPEARANCE_CSS = `
${ROOT} {
  --cms-fs: 1;
  --cms-accent: #B08D57; --cms-accent-strong: #8A6A35; --cms-accent-from: #A07A40; --cms-chart: #B5893F;
  --cms-accent-soft-light: #F6EEDD; --cms-accent-text-light: #8A6A35; --cms-accent-text-dark: #E2C48E;
  --cms-alpha: 0.5; --cms-blur: 28px; --cms-saturate: 1.6;
}
${accentCss}
${ROOT}[data-cms-glass="balanced"] { --cms-alpha: 0.72; --cms-blur: 16px; --cms-saturate: 1.3; }
${ROOT}[data-cms-glass="solid"] { --cms-alpha: 0.98; --cms-blur: 0px; --cms-saturate: 1; }
${ROOT}[data-cms-font="small"] { --cms-fs: 0.93; }
${ROOT}[data-cms-font="large"] { --cms-fs: 1.08; }

/* ---------- light */
${ROOT}, ${ROOT}[data-cms-theme="light"] {
  color-scheme: light;
  --cms-ink: #0B0B0B; --cms-text: #2A2620; --cms-text-2: #4A443B; --cms-muted: #5E5A52; --cms-subtle: #7A7266;
  --cms-line: rgba(176,141,87,0.20); --cms-line-strong: rgba(150,118,68,0.34);
  --cms-surface-rgb: 255 253 248;
  --cms-field: rgba(255,255,255,0.88); --cms-field-soft: rgba(255,255,255,0.62); --cms-field-strong: #FFFFFF;
  --cms-surface-2: rgba(251,247,239,0.92); --cms-modal: rgba(255,253,248,calc(0.5 + var(--cms-alpha) * 0.48));
  --cms-hover: rgba(246,236,214,0.6); --cms-track: rgba(176,141,87,0.14);
  --cms-accent-soft: var(--cms-accent-soft-light); --cms-accent-text: var(--cms-accent-text-light);
  --cms-highlight: rgba(255,255,255,0.65); --cms-shadow: 0 24px 60px -28px rgba(122,90,40,0.35);
  --cms-canvas: #F6EEDD;
}
/* ---------- dark: deep ink glass, same gold accents */
${ROOT}[data-cms-theme="dark"] {
  color-scheme: dark;
  --cms-ink: #F6EEE2; --cms-text: #EADFCF; --cms-text-2: #D8CCB8; --cms-muted: #BDB19D; --cms-subtle: #A79B86;
  --cms-line: rgba(233,217,182,0.13); --cms-line-strong: rgba(233,217,182,0.24);
  --cms-surface-rgb: 26 22 17;
  --cms-field: rgba(38,32,24,0.85); --cms-field-soft: rgba(38,32,24,0.55); --cms-field-strong: #2A231A;
  --cms-surface-2: rgba(34,28,21,0.94); --cms-modal: rgba(26,22,17,calc(0.6 + var(--cms-alpha) * 0.38));
  --cms-hover: rgba(233,217,182,0.07); --cms-track: rgba(233,217,182,0.10);
  --cms-accent-soft: color-mix(in srgb, var(--cms-accent) 22%, transparent); --cms-accent-text: var(--cms-accent-text-dark);
  --cms-highlight: rgba(255,240,215,0.10); --cms-shadow: 0 30px 70px -30px rgba(0,0,0,0.7);
  --cms-canvas: #120F0B;
}

/* ---------- floating glass surface */
${ROOT} .cms-glass {
  background-color: rgb(var(--cms-surface-rgb) / var(--cms-alpha));
  -webkit-backdrop-filter: blur(var(--cms-blur)) saturate(var(--cms-saturate));
  backdrop-filter: blur(var(--cms-blur)) saturate(var(--cms-saturate));
  border: 1px solid var(--cms-line);
  box-shadow: inset 0 0 0 1px var(--cms-highlight), var(--cms-shadow);
}
/* popovers / dropdowns: almost opaque so content behind never bleeds through */
${ROOT} .cms-popover {
  background-color: rgb(var(--cms-surface-rgb) / 0.92);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  backdrop-filter: blur(24px) saturate(1.4);
  border: 1px solid var(--cms-line-strong);
  box-shadow: inset 0 0 0 1px var(--cms-highlight), 0 24px 50px -18px rgba(40,28,10,0.45);
}
${ROOT} .cms-glass-strong { background-color: rgb(var(--cms-surface-rgb) / calc(0.35 + var(--cms-alpha) * 0.62)); }
${ROOT} .cms-canvas { background-color: var(--cms-canvas); color: var(--cms-ink); }
${ROOT} .cms-backdrop-wash { background: linear-gradient(160deg, rgba(246,238,221,0.9) 0%, rgba(251,247,239,0.6) 45%, rgba(240,226,200,0.8) 100%); }
${ROOT}[data-cms-theme="dark"] .cms-backdrop-wash { background: linear-gradient(160deg, #17130E 0%, #0F0C09 55%, #1B150E 100%); }
${ROOT}[data-cms-theme="dark"] .cms-blob { opacity: 0.35; }
${ROOT} table tbody tr { background-color: transparent; }
${ROOT}[data-cms-glass="glass"] table tbody { background-color: rgb(var(--cms-surface-rgb) / 0.28); }

/* ---------- density */
${ROOT}[data-cms-density="compact"] main td, ${ROOT}[data-cms-density="compact"] main th { padding-top: 0.4rem; padding-bottom: 0.4rem; }
${ROOT}[data-cms-density="compact"] main .cms-glass.p-5, ${ROOT}[data-cms-density="compact"] main .cms-glass.p-6 { padding: 1rem; }
${ROOT}[data-cms-density="compact"] main .space-y-5 > * + * { margin-top: 0.85rem; }
${ROOT}[data-cms-density="compact"] main .gap-5 { gap: 0.85rem; }

/* ---------- motion */
${ROOT}[data-cms-motion="reduce"] *, ${ROOT}[data-cms-motion="reduce"] *::before, ${ROOT}[data-cms-motion="reduce"] *::after {
  animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important;
}

/* switches / black chips follow the accent so they stay visible in dark mode */
${ROOT} .peer:checked ~ ${esc("peer-checked:bg-[#0B0B0B]")} { background-color: var(--cms-accent-strong); }
${ROOT}[data-cms-theme="dark"] ${esc("bg-[#0B0B0B]")}, ${ROOT}[data-cms-theme="dark"] ${esc("bg-[#0b0b0b]")} { background-color: #F1E6D3; color: #15110C; }
${ROOT}[data-cms-theme="dark"] ${esc("bg-[#D9CFBC]")} { background-color: rgba(233,217,182,0.25); }

/* ---------- Arabic (html lang="ar", dir="rtl"): Arabic faces, no wide letter-spacing (it breaks joined letters) */
${AR} ${esc("font-[family-name:var(--font-cms-body)]")}, ${AR} body { font-family: var(--font-ar-sans), var(--font-cms-body), system-ui, sans-serif; }
${AR} ${esc("font-[family-name:var(--font-cms-display)]")} { font-family: var(--font-ar-display), var(--font-cms-display), serif; }
${AR} [class*="tracking-"]:not(.sc-loader *) { letter-spacing: 0 !important; }
${AR} ${esc("uppercase")} { text-transform: none; }
${AR} code, ${AR} kbd { direction: ltr; unicode-bidi: isolate; }

${fonts}
${remap}
`;
