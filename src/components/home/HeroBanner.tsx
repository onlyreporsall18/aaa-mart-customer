"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguageStore } from "@/store/useLanguageStore";
import type { Banner } from "@/types/database";

const LOCAL_HERO_SLIDES: Banner[] = [
  {
    id: "hero-delivery",
    title: "Fresh Groceries Delivered in 15 Mins",
    subtitle:
      "Fastest hyper-local delivery across Amalapuram with Cash on Delivery.",
    tag_text: "AAA MART EXPRESS · 533201",
    cta_text: "Shop Now",
    target_category_id: null,
    image_url: "/banners/hero-delivery.png",
    bg_gradient: null,
    display_order: 0,
    is_active: true,
    created_at: "",
  },
  {
    id: "hero-produce",
    title: "Farm-Fresh Vegetables & Fruits Daily",
    subtitle:
      "Handpicked local greens, roots, and seasonal Konaseema produce.",
    tag_text: "FARM TO DOORSTEP",
    cta_text: "Shop Fresh",
    target_category_id: "fresh-vegetables",
    image_url: "/banners/hero-produce.png",
    bg_gradient: null,
    display_order: 1,
    is_active: true,
    created_at: "",
  },
  {
    id: "hero-dairy",
    title: "Morning Milk, Bread & Farm Eggs",
    subtitle:
      "Start your morning with chilled dairy, fresh batter, and bakery essentials.",
    tag_text: "MORNING ESSENTIALS",
    cta_text: "Order Dairy",
    target_category_id: "dairy-bread-eggs",
    image_url: "/banners/hero-dairy.png",
    bg_gradient: null,
    display_order: 2,
    is_active: true,
    created_at: "",
  },
];

export function HeroBanner({ banners }: { banners: Banner[] }) {
  const slides = React.useMemo(
    () => [...LOCAL_HERO_SLIDES, ...banners.slice(0, 3)],
    [banners]
  );

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  React.useEffect(() => {
    if (isPaused || slides.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const current = slides[activeIndex % slides.length];
  const ctaHref = current.target_category_id
    ? `/categories?category=${encodeURIComponent(current.target_category_id)}`
    : "/categories";

  function handlePrev() {
    setActiveIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  return (
    <section
      aria-label="Featured promotions"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative h-[280px] w-full overflow-hidden rounded-[24px] bg-[#022C22] shadow-[0_20px_50px_rgba(2,44,34,0.18)] sm:h-[340px] md:h-[400px]"
    >
      {/* 100% Full-Bleed Background Image */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 h-full w-full"
        >
          {current.image_url && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={current.image_url}
              alt={current.title}
              fetchPriority="high"
              className="h-full w-full object-cover object-center"
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Dark Forest Green Gradient Scrim for 100% Text Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#022C22]/95 via-[#064E3B]/65 to-transparent md:bg-gradient-to-r md:from-[#022C22]/92 md:via-[#064E3B]/70 md:to-[#064E3B]/20"
      />

      {/* Foreground Content */}
      <div className="relative z-10 flex h-full w-full flex-col justify-end p-5 sm:p-8 md:max-w-[58%] md:justify-center md:p-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start gap-2.5 sm:gap-3.5"
          >
            <span className="inline-flex items-center rounded-full bg-[#10B981] px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-[#022C22] uppercase sm:text-[11px]">
              {current.tag_text || "AMALAPURAM · 533201"}
            </span>

            <h1 className="line-clamp-2 font-heading text-2xl leading-[1.1] font-bold tracking-[-0.025em] text-[#FFFFFF] sm:text-4xl md:text-5xl">
              {current.title}
            </h1>

            {current.subtitle && (
              <p className="line-clamp-2 max-w-md text-xs leading-relaxed text-white/85 sm:text-sm md:text-base">
                {current.subtitle}
              </p>
            )}

            <div className="pt-1">
              <Link
                href={ctaHref}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#FFFFFF] px-5 font-heading text-xs font-bold text-[#022C22] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-50 sm:h-11 sm:px-6 sm:text-sm"
              >
                <span>
                  {activeLang === "te"
                    ? "ఇప్పుడే కొనండి"
                    : current.cta_text || "Shop Now"}
                </span>
                <ArrowRight
                  className="size-4"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Subtle Slide Controls (Bottom-Right) */}
      {slides.length > 1 && (
        <div className="absolute right-4 bottom-4 z-20 flex items-center gap-2 sm:right-6 sm:bottom-6">
          <div className="hidden items-center gap-1.5 sm:flex">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={cn(
                  "h-1.5 cursor-pointer rounded-full transition-all",
                  index === activeIndex
                    ? "w-6 bg-[#FFFFFF]"
                    : "w-1.5 bg-white/40 hover:bg-white/70"
                )}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous banner"
            className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-[#FFFFFF] transition-colors hover:bg-white/25"
          >
            <ChevronLeft className="size-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next banner"
            className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-[#FFFFFF] transition-colors hover:bg-white/25"
          >
            <ChevronRight className="size-4" strokeWidth={2} />
          </button>
        </div>
      )}
    </section>
  );
}
