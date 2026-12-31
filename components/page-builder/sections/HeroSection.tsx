"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useId, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { fetchBanners, selectBanners, selectBannersIsLoading } from "@/slice/ContentSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { PageSettings } from "@/types/models";
import PerfumeSprayArt from "@/components/store/PerfumeSprayArt";
import { undot } from "@/components/store/ui";
import { useT } from "@/i18n/I18nProvider";
import { link, SmartLink, str } from "./shared";

const OVERLAYS: Record<string, string> = {
  none: "",
  light: "bg-[radial-gradient(ellipse_at_center,rgba(11,11,11,0.05),rgba(11,11,11,0.45)_75%)]",
  medium: "bg-[radial-gradient(ellipse_at_center,rgba(11,11,11,0.15),rgba(11,11,11,0.75)_75%)]",
  strong: "bg-[radial-gradient(ellipse_at_center,rgba(11,11,11,0.35),rgba(11,11,11,0.88)_75%)]",
};

const heroButton = "inline-flex min-h-12 items-center justify-center rounded-full px-8 text-[11px] font-medium uppercase tracking-[0.26em] transition";
const primaryButton = `${heroButton} bg-[#E9D9B6] text-[#0B0B0B] shadow-[0_12px_30px_-12px_rgba(232,182,74,0.7)] hover:bg-white`;
const secondaryButton = `${heroButton} border border-[#E9D9B6]/80 bg-white/5 text-white backdrop-blur hover:bg-white/15`;

/** Drifting champagne mist + gold sparkles over the hero (still under prefers-reduced-motion). */
function MistLayer() {
  const puffs = [
    { left: "8%", size: 180, delay: 0, dur: 14 },
    { left: "26%", size: 120, delay: 3, dur: 12 },
    { left: "62%", size: 220, delay: 1.5, dur: 16 },
    { left: "80%", size: 140, delay: 5, dur: 13 },
    { left: "44%", size: 160, delay: 7, dur: 15 },
  ];
  return (
    <div aria-hidden="true" className="sf-hero-mist pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <style>{MIST_CSS}</style>
      {puffs.map((p, i) => (
        <span
          key={i}
          className="sf-puff absolute bottom-[-30%] rounded-full bg-[#F4E7CC]/40 blur-2xl"
          style={{ left: p.left, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }}
        />
      ))}
      {[
        ["14%", "22%", 0],
        ["84%", "18%", 1.2],
        ["72%", "70%", 2.4],
        ["22%", "74%", 3.6],
      ].map(([left, top, delay], i) => (
        <svg key={i} viewBox="-6 -6 12 12" className="sf-spark absolute h-3 w-3 sm:h-4 sm:w-4" style={{ left: String(left), top: String(top), animationDelay: `${delay}s` }}>
          <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="#E8B64A" />
        </svg>
      ))}
    </div>
  );
}

const MIST_CSS = `
.sf-hero-mist .sf-puff { opacity: 0; animation: sf-puff 14s ease-in-out infinite; }
.sf-hero-mist .sf-spark { opacity: .7; animation: sf-spark 4.8s ease-in-out infinite; }
@keyframes sf-puff { 0% { transform: translate(0, 0) scale(.6); opacity: 0; } 25% { opacity: .9; } 100% { transform: translate(-60px, -120vh) scale(1.5); opacity: 0; } }
@keyframes sf-spark { 0%, 100% { transform: scale(.6) rotate(0); opacity: .35; } 50% { transform: scale(1.1) rotate(45deg); opacity: .95; } }
@media (prefers-reduced-motion: reduce) {
  .sf-hero-mist .sf-puff { animation: none; opacity: .5; transform: translateY(-40%); }
  .sf-hero-mist .sf-spark { animation: none; }
}
`;

function HeroFrame({ image, mobileImage, alt, overlay, children }: { image: string; mobileImage?: string | null; alt: string; overlay: string; children: ReactNode }) {
  if (!image) {
    // No image: a light hero with the perfume-spray illustration.
    return (
      <section className="px-3 pt-3 sm:px-4 lg:px-6">
        <div className="sf-glass relative mx-auto grid max-w-[1320px] items-center gap-6 overflow-hidden rounded-[28px] px-6 py-12 sm:rounded-[36px] sm:px-10 md:grid-cols-[1.1fr_1fr] lg:max-h-[600px] lg:px-16">
          <div className="relative z-[1] text-center md:[&_.mx-auto]:ms-0 md:[&_.justify-center]:justify-start md:text-start [&_h1]:!text-[#0B0B0B] [&_em]:!text-[#7A5A28] [&_p]:!text-[#5E5A52] [&>p:first-child]:!border-[#E2D6BF] [&>p:first-child]:!text-[#7A5A28] [&_a]:!border-[#B08D57] [&_a]:!text-[#0B0B0B]">{children}</div>
          <PerfumeSprayArt className="mx-auto max-h-[300px] w-full max-w-[480px] lg:max-h-[440px]" />
        </div>
      </section>
    );
  }
  return (
    <section className="px-3 pt-3 sm:px-4 lg:px-6">
      <div className="relative isolate mx-auto flex h-[min(440px,72vh)] min-h-[380px] max-w-[1320px] items-center justify-center overflow-hidden rounded-[28px] bg-[#0B0B0B] text-center text-white shadow-[0_40px_80px_-40px_rgba(122,90,40,0.6)] sm:rounded-[36px] sm:h-[min(520px,70vh)] lg:h-[min(600px,70vh)] lg:min-h-[460px]">
        <picture>
          {mobileImage ? <source media="(max-width: 767px)" srcSet={mobileImage} /> : null}
          <img src={image} alt={alt} className="absolute inset-0 -z-20 h-full w-full object-cover opacity-75" />
        </picture>
        {OVERLAYS[overlay] ? <div className={`absolute inset-0 -z-10 ${OVERLAYS[overlay]}`} /> : null}
        <MistLayer />
        <div className="pointer-events-none absolute inset-3 rounded-[22px] border border-[#E9D9B6]/30 sm:inset-5 sm:rounded-[28px]" aria-hidden="true" />
        <div className="max-w-2xl px-6 py-10">{children}</div>
      </div>
    </section>
  );
}

/** One slide of the home hero (a CMS banner, or the hero's own settings). */
interface Slide {
  key: string;
  image: string;
  mobileImage?: string | null;
  alt: string;
  title: string;
  emphasis?: string;
  subtitle?: string;
  primary?: { href: string; label: string } | null;
  secondary?: { href: string; label: string } | null;
}

/**
 * Home hero. Every active CMS banner (/storefront/banners, display order) becomes a slide of an
 * auto-playing, hand-movable slider; with no banners the hero's own settings make a single slide.
 */
export default function HeroSection({ settings }: { settings: PageSettings }) {
  const dispatch = useAppDispatch();
  const t = useT("storefront");
  const banners = useAppSelector(selectBanners);
  const bannersLoading = useAppSelector(selectBannersIsLoading);

  // Banners are always looked up (use_cms_banners now defaults on in the renderer).
  useEffect(() => {
    void dispatch(fetchBanners());
  }, [dispatch]);

  const overlay = str(settings, "overlay") || "medium";
  const eyebrow = str(settings, "eyebrow");
  const secondary = link(settings, "secondary_link");
  const primaryLink = link(settings, "primary_link");

  const slides: Slide[] = [...banners]
    .sort((a, b) => a.display_order - b.display_order)
    .map((b) => ({
      key: String(b.id),
      image: b.image_url,
      mobileImage: b.mobile_image_url,
      alt: b.title ?? "",
      title: b.title ?? "",
      subtitle: b.subtitle ?? "",
      // A banner without a link gets no button (nothing invented); its label falls back to the hero's, then "Discover".
      primary: b.link_url ? { href: b.link_url, label: b.button_text || primaryLink?.label || t("catalog.discover", "Discover") } : null,
    }));

  if (slides.length) return <HeroSlider slides={slides} eyebrow={eyebrow} />;
  if (bannersLoading) {
    return (
      <section className="px-3 pt-3 sm:px-4 lg:px-6">
        <div className="mx-auto h-[min(440px,72vh)] max-w-[1320px] animate-pulse rounded-[28px] bg-white/55 sm:h-[min(520px,70vh)] sm:rounded-[36px] lg:h-[min(600px,70vh)]" />
      </section>
    );
  }

  const emphasis = str(settings, "title_emphasis");
  const subtitle = str(settings, "subtitle");
  return (
    <HeroFrame image={str(settings, "image")} alt={str(settings, "image_alt")} overlay={overlay}>
      {eyebrow ? <p className="inline-flex rounded-full border border-[#E9D9B6]/40 bg-white/10 px-4 py-1.5 text-[10px] uppercase tracking-[0.4em] text-[#E9D9B6] backdrop-blur sm:text-[11px]">{eyebrow}</p> : null}
      <h1 className="mt-5 font-display text-[34px] font-normal leading-[1.05] sm:text-[46px] lg:text-[54px]">
        {str(settings, "title")}
        {emphasis ? (
          <>
            {" "}
            <em className="text-[#E9D9B6]">{emphasis}</em>
          </>
        ) : null}
      </h1>
      <div className="mx-auto my-6 h-px w-16 bg-gradient-to-r from-transparent via-[#E9D9B6] to-transparent" />
      {subtitle ? <p className="mx-auto max-w-lg text-[15px] font-light leading-relaxed text-[#F3ECDF] sm:text-[16px]">{subtitle}</p> : null}
      {primaryLink || secondary ? (
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          {primaryLink ? (
            <SmartLink href={primaryLink.href} className={primaryButton}>
              {primaryLink.label}
            </SmartLink>
          ) : null}
          {secondary ? (
            <SmartLink href={secondary.href} className={secondaryButton}>
              {secondary.label}
            </SmartLink>
          ) : null}
        </div>
      ) : null}
    </HeroFrame>
  );
}

// ---- slider ------------------------------------------------------------------------------------------

const INTERVAL_MS = 6000;

type SliderState = { index: number; announce: string };
type SliderAction = { type: "go"; index: number; count: number; announce?: string } | { type: "step"; delta: number; count: number; announce?: string };

function sliderReducer(state: SliderState, action: SliderAction): SliderState {
  const index = action.type === "go" ? action.index : state.index + action.delta;
  const next = ((index % action.count) + action.count) % action.count;
  return { index: next, announce: action.announce ?? state.announce };
}

const subscribeReducedMotion = (cb: () => void) => {
  const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  query?.addEventListener("change", cb);
  return () => query?.removeEventListener("change", cb);
};
const getReducedMotion = () => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
const subscribeVisibility = (cb: () => void) => {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
};

function HeroSlider({ slides, eyebrow }: { slides: Slide[]; eyebrow: string }) {
  const t = useT("storefront");
  const count = slides.length;
  const [state, dispatchSlide] = useReducer(sliderReducer, { index: 0, announce: "" });
  const [hovering, setHovering] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [playing, setPlaying] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const autoplay = count > 1 && (playing ?? !reducedMotion);
  const paused = !autoplay || hovering || focusWithin || hidden;
  const index = Math.min(state.index, count - 1);
  const dragStart = useRef<number | null>(null);
  const dragged = useRef(false);
  const regionId = useId();

  // The timer only dispatches from its callback; re-created after each move so a manual change gets a full interval.
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => dispatchSlide({ type: "step", delta: 1, count }), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, count, state.index]);

  const label = (i: number) => t("hero.slide_announce", "Slide {index} of {total}: {title}", { index: i + 1, total: count, title: slides[i].title });
  const go = (i: number) => dispatchSlide({ type: "go", index: i, count, announce: label(((i % count) + count) % count) });
  const step = (delta: number) => go(index + delta);

  // In RTL the "next" direction is to the left (keys and swipes are mirrored).
  const isRtl = (el: Element) => getComputedStyle(el).direction === "rtl";
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const forward = event.key === "ArrowRight" ? 1 : -1;
    step(isRtl(event.currentTarget) ? -forward : forward);
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragStart.current = event.clientX;
    dragged.current = false;
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    const dx = event.clientX - dragStart.current;
    dragStart.current = null;
    if (Math.abs(dx) > 48) {
      dragged.current = true;
      const forward = dx < 0 ? 1 : -1;
      step(isRtl(event.currentTarget) ? -forward : forward);
    }
  }

  return (
    <section className="px-3 pt-3 sm:px-4 lg:px-6">
      <style>{SLIDER_CSS}</style>
      <div
        id={regionId}
        role="region"
        aria-roledescription="carousel"
        aria-label={t("hero.carousel_label", "Featured")}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setFocusWithin(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
        }}
        className="sf-slider relative isolate mx-auto h-[min(440px,72vh)] min-h-[380px] max-w-[1320px] overflow-hidden rounded-[28px] bg-[#17120C] text-white shadow-[0_40px_80px_-40px_rgba(122,90,40,0.6)] outline-none focus-visible:ring-2 focus-visible:ring-[#E9D9B6] sm:h-[min(520px,70vh)] sm:rounded-[36px] lg:h-[min(600px,70vh)] lg:min-h-[460px]"
      >
        <div
          className="absolute inset-0 touch-pan-y select-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (dragStart.current = null)}
          onClickCapture={(e) => {
            if (dragged.current) {
              e.preventDefault();
              e.stopPropagation();
              dragged.current = false;
            }
          }}
          onDragStart={(e) => e.preventDefault()}
        >
          {slides.map((slide, i) => {
            const active = i === index;
            return (
              <div
                key={slide.key}
                role="group"
                aria-roledescription="slide"
                aria-label={t("product.slide_of", "{index} of {total}", { index: i + 1, total: count })}
                aria-hidden={!active}
                inert={!active}
                className={`sf-slide absolute inset-0 transition-opacity duration-700 ease-out ${active ? "z-[1] opacity-100" : "z-0 opacity-0"}`}
              >
                {/* soft blurred wash of the same image for colour */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={slide.image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl" />
                <div className="absolute inset-0 overflow-hidden lg:start-[40%]">
                  <picture>
                    {slide.mobileImage ? <source media="(max-width: 767px)" srcSet={slide.mobileImage} /> : null}
                    <img
                      src={slide.image}
                      alt={slide.alt}
                      width={800}
                      height={1000}
                      sizes="(min-width: 1024px) 60vw, 100vw"
                      loading={i === 0 ? "eager" : "lazy"}
                      draggable={false}
                      className={`h-full w-full object-cover ${active ? "sf-kenburns" : ""}`}
                    />
                  </picture>
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/90 via-[#0B0B0B]/35 to-[#0B0B0B]/10 lg:bg-[linear-gradient(90deg,#17120C_0%,#17120C_38%,rgba(23,18,12,0.55)_55%,rgba(23,18,12,0)_75%)] lg:rtl:bg-[linear-gradient(270deg,#17120C_0%,#17120C_38%,rgba(23,18,12,0.55)_55%,rgba(23,18,12,0)_75%)]" />
                <MistLayer />

                <div className="relative z-[1] flex h-full items-end px-6 pb-20 sm:px-10 lg:items-center lg:px-16 lg:pb-0">
                  <div className="max-w-[520px]">
                    {eyebrow ? (
                      <p className="inline-flex rounded-full border border-[#E9D9B6]/40 bg-white/10 px-4 py-1.5 text-[10px] uppercase tracking-[0.36em] text-[#E9D9B6] backdrop-blur sm:text-[11px]">{eyebrow}</p>
                    ) : null}
                    {i === 0 ? (
                      <h1 className="sf-dot mt-4 font-display text-[34px] font-normal leading-[1.05] sm:text-[46px] lg:text-[56px]">{undot(slide.title)}</h1>
                    ) : (
                      <h2 className="sf-dot mt-4 font-display text-[34px] font-normal leading-[1.05] sm:text-[46px] lg:text-[56px]">{undot(slide.title)}</h2>
                    )}
                    <div className="my-5 h-px w-16 bg-gradient-to-r from-[#E9D9B6] to-transparent rtl:bg-gradient-to-l" />
                    {slide.subtitle ? <p className="max-w-md text-[15px] font-light leading-relaxed text-[#F3ECDF] sm:text-[16px]">{slide.subtitle}</p> : null}
                    {slide.primary || slide.secondary ? (
                      <div className="mt-7 flex flex-wrap gap-3">
                        {slide.primary ? (
                          <SmartLink href={slide.primary.href} className={primaryButton}>
                            {slide.primary.label}
                          </SmartLink>
                        ) : null}
                        {slide.secondary ? (
                          <SmartLink href={slide.secondary.href} className={secondaryButton}>
                            {slide.secondary.label}
                          </SmartLink>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {count > 1 ? (
          <div className="absolute inset-x-4 bottom-4 z-[2] flex items-center justify-between gap-3 sm:inset-x-6 sm:bottom-6 lg:inset-x-16">
            <div className="flex items-center gap-2" role="group" aria-label={t("hero.choose_slide", "Choose slide")}>
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={t("hero.show_slide", "Show slide {index}: {title}", { index: i + 1, title: slide.title })}
                  aria-current={i === index ? "true" : undefined}
                  aria-controls={regionId}
                  className="group grid h-11 place-items-center"
                >
                  <span className={`relative block h-1 overflow-hidden rounded-full bg-white/30 transition-all ${i === index ? "w-12 sm:w-16" : "w-5 group-hover:bg-white/60"}`}>
                    {i === index ? (
                      <span
                        key={`${state.index}-${paused}`}
                        className={`sf-progress absolute inset-y-0 start-0 rounded-full bg-[#E9D9B6] ${paused ? "w-full" : ""}`}
                        style={{ animationDuration: `${INTERVAL_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                      />
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying(!autoplay)}
                aria-label={autoplay ? t("hero.pause", "Pause slideshow") : t("hero.play", "Play slideshow")}
                className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
              >
                {autoplay ? <Pause size={15} strokeWidth={1.6} /> : <Play size={15} strokeWidth={1.6} />}
              </button>
              <button type="button" onClick={() => step(-1)} aria-label={t("hero.previous", "Previous slide")} aria-controls={regionId} className="hidden h-11 w-11 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 sm:grid">
                <ChevronLeft size={18} strokeWidth={1.5} className="rtl:-scale-x-100" />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t("hero.next", "Next slide")} aria-controls={regionId} className="hidden h-11 w-11 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 sm:grid">
                <ChevronRight size={18} strokeWidth={1.5} className="rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {state.announce}
        </p>
      </div>
    </section>
  );
}

const SLIDER_CSS = `
.sf-slider .sf-kenburns { animation: sf-kenburns 9s ease-out both; transform-origin: 60% 45%; }
.sf-slider .sf-progress { width: 0; animation-name: sf-progress; animation-timing-function: linear; animation-fill-mode: forwards; }
@keyframes sf-kenburns { from { transform: scale(1.02); } to { transform: scale(1.1); } }
@keyframes sf-progress { from { width: 0; } to { width: 100%; } }
@media (prefers-reduced-motion: reduce) {
  .sf-slider .sf-kenburns { animation: none; }
  .sf-slider .sf-slide { transition: none; }
  .sf-slider .sf-progress { animation: none; width: 100%; }
}
`;
