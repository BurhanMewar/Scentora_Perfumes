/**
 * Per-staff appearance preferences for the CMS (theme, accent, transparency, density, sidebar, font size,
 * motion). Kept in localStorage per user id and applied as data-attributes on <html> while the admin is open.
 * A tiny external store so React reads it with useSyncExternalStore (no setState in effects).
 */

export type ThemePref = "light" | "dark" | "system";
export type AccentPref = "gold" | "rose" | "champagne" | "emerald" | "sapphire";
export type GlassPref = "solid" | "balanced" | "glass";
export type DensityPref = "comfortable" | "compact";
export type SidebarPref = "expanded" | "collapsed";
export type FontPref = "small" | "default" | "large";

export interface AppearancePrefs {
  theme: ThemePref;
  accent: AccentPref;
  glass: GlassPref;
  density: DensityPref;
  sidebar: SidebarPref;
  font: FontPref;
  /** null = follow the operating system's "reduce motion" setting. */
  reduceMotion: boolean | null;
}

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: "light",
  accent: "gold",
  glass: "glass",
  density: "comfortable",
  sidebar: "expanded",
  font: "default",
  reduceMotion: null,
};

export const STORAGE_PREFIX = "scentora.cms.appearance.";
export const LAST_USER_KEY = `${STORAGE_PREFIX}last`;

type Listener = () => void;
let state: { userId: string | null; prefs: AppearancePrefs } = { userId: null, prefs: DEFAULT_APPEARANCE };
const listeners = new Set<Listener>();

function sanitize(raw: unknown): AppearancePrefs {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<AppearancePrefs>;
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T) => (allowed.includes(v as T) ? (v as T) : fallback);
  return {
    theme: pick(p.theme, ["light", "dark", "system"] as const, DEFAULT_APPEARANCE.theme),
    accent: pick(p.accent, ["gold", "rose", "champagne", "emerald", "sapphire"] as const, DEFAULT_APPEARANCE.accent),
    glass: pick(p.glass, ["solid", "balanced", "glass"] as const, DEFAULT_APPEARANCE.glass),
    density: pick(p.density, ["comfortable", "compact"] as const, DEFAULT_APPEARANCE.density),
    sidebar: pick(p.sidebar, ["expanded", "collapsed"] as const, DEFAULT_APPEARANCE.sidebar),
    font: pick(p.font, ["small", "default", "large"] as const, DEFAULT_APPEARANCE.font),
    reduceMotion: typeof p.reduceMotion === "boolean" ? p.reduceMotion : null,
  };
}

function load(userId: string | null): AppearancePrefs {
  try {
    const id = userId ?? window.localStorage.getItem(LAST_USER_KEY);
    if (!id) return DEFAULT_APPEARANCE;
    const raw = window.localStorage.getItem(STORAGE_PREFIX + id);
    return raw ? sanitize(JSON.parse(raw)) : DEFAULT_APPEARANCE;
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

function save() {
  if (!state.userId) return;
  try {
    window.localStorage.setItem(STORAGE_PREFIX + state.userId, JSON.stringify(state.prefs));
    window.localStorage.setItem(LAST_USER_KEY, state.userId);
  } catch {
    /* storage blocked: preferences last for this tab only */
  }
}

const media = (q: string) => (typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(q) : null);

/** Routes under /admin that render storefront UI (the page-builder preview iframe) keep the storefront look. */
export const UNTHEMED_PREFIX = "/admin/page-builder-preview";
const isUnthemed = () => typeof location !== "undefined" && location.pathname.startsWith(UNTHEMED_PREFIX);

/** Writes the resolved preferences onto <html> (DOM only — safe to call any time). */
export function applyAppearance(prefs: AppearancePrefs = state.prefs) {
  if (typeof document === "undefined") return;
  if (isUnthemed()) return clearAppearance();
  const root = document.documentElement;
  const dark = prefs.theme === "dark" || (prefs.theme === "system" && Boolean(media("(prefers-color-scheme: dark)")?.matches));
  const reduce = prefs.reduceMotion ?? Boolean(media("(prefers-reduced-motion: reduce)")?.matches);
  root.setAttribute("data-cms-ui", "");
  root.setAttribute("data-cms-theme", dark ? "dark" : "light");
  root.setAttribute("data-cms-accent", prefs.accent);
  root.setAttribute("data-cms-glass", prefs.glass);
  root.setAttribute("data-cms-density", prefs.density);
  root.setAttribute("data-cms-font", prefs.font);
  root.setAttribute("data-cms-motion", reduce ? "reduce" : "full");
}

/** Removes the admin attributes (leaving the console for the storefront). */
export function clearAppearance() {
  if (typeof document === "undefined") return;
  for (const a of ["data-cms-ui", "data-cms-theme", "data-cms-accent", "data-cms-glass", "data-cms-density", "data-cms-font", "data-cms-motion"]) {
    document.documentElement.removeAttribute(a);
  }
}

function emit() {
  applyAppearance();
  for (const l of listeners) l();
}

export const appearanceStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state.prefs,
  getServerSnapshot: () => DEFAULT_APPEARANCE,
  /** Switches to the signed-in staff member's saved preferences (or the last user's before sign-in). */
  setUser(userId: string | null) {
    if (userId === state.userId && state.prefs !== DEFAULT_APPEARANCE) return;
    state = { userId, prefs: load(userId) };
    if (userId) save();
    emit();
  },
  update(patch: Partial<AppearancePrefs>) {
    state = { ...state, prefs: sanitize({ ...state.prefs, ...patch }) };
    save();
    emit();
  },
  reset() {
    state = { ...state, prefs: DEFAULT_APPEARANCE };
    save();
    emit();
  },
  /** Re-resolve "system" theme / OS motion after the OS setting changes. */
  refresh: () => applyAppearance(),
};

/**
 * Inline, pre-paint version of load + apply for the admin layout (runs before React hydrates,
 * so the console never flashes the wrong theme). Kept dependency-free.
 */
export const PREPAINT_SCRIPT = `(function(){try{if(location.pathname.indexOf(${JSON.stringify(UNTHEMED_PREFIX)})===0)return;var P=${JSON.stringify(STORAGE_PREFIX)},d=${JSON.stringify(DEFAULT_APPEARANCE)},id=localStorage.getItem(P+"last"),p=d;if(id){var r=localStorage.getItem(P+id);if(r){p=Object.assign({},d,JSON.parse(r));}}var m=function(q){return window.matchMedia&&window.matchMedia(q).matches;};var dark=p.theme==="dark"||(p.theme==="system"&&m("(prefers-color-scheme: dark)"));var red=typeof p.reduceMotion==="boolean"?p.reduceMotion:m("(prefers-reduced-motion: reduce)");var h=document.documentElement;h.setAttribute("data-cms-ui","");h.setAttribute("data-cms-theme",dark?"dark":"light");h.setAttribute("data-cms-accent",p.accent);h.setAttribute("data-cms-glass",p.glass);h.setAttribute("data-cms-density",p.density);h.setAttribute("data-cms-font",p.font);h.setAttribute("data-cms-motion",red?"reduce":"full");}catch(e){}})();`;
