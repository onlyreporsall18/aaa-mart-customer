"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { getLocalizedText, useLanguageStore } from "@/store/useLanguageStore";
import type { Category } from "@/types/database";

function CategoryCircleImage({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = React.useState(false);

  return (
    <motion.div
      whileHover={{ scale: 1.07 }}
      transition={{ type: "spring", stiffness: 360, damping: 22 }}
      className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F7F9F8] shadow-sm ring-1 ring-slate-100 md:size-24"
    >
      {!src || failed ? (
        <LayoutGrid
          className="size-7 text-[#10B981]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </motion.div>
  );
}

export function CategoryStrip({ categories }: { categories: Category[] }) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  if (categories.length === 0) return null;

  function scrollByOffset(delta: number) {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  }

  return (
    <section
      aria-labelledby="popular-categories-heading"
      className="flex flex-col gap-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id="popular-categories-heading"
          className="font-heading text-xl font-bold tracking-[-0.03em] text-[#0F172A] sm:text-2xl"
        >
          {activeLang === "te" ? "ప్రముఖ వర్గాలు" : "Popular Categories"}
        </h2>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scrollByOffset(-340)}
              aria-label="Scroll categories left"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-[#FFFFFF] text-[#0F172A] shadow-xs transition-colors hover:bg-[#F7F9F8]"
            >
              <ChevronLeft className="size-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => scrollByOffset(340)}
              aria-label="Scroll categories right"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-[#FFFFFF] text-[#0F172A] shadow-xs transition-colors hover:bg-[#F7F9F8]"
            >
              <ChevronRight className="size-4" strokeWidth={2} />
            </button>
          </div>

          <Link
            href="/categories"
            className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] shadow-xs transition-opacity hover:opacity-95"
          >
            <span>{activeLang === "te" ? "అన్నీ చూడండి" : "See all"}</span>
            <ArrowRight
              className="size-3.5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      <motion.div
        ref={scrollRef}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.35 }}
        className="no-scrollbar flex gap-4 overflow-x-auto px-0.5 py-2 sm:gap-5"
      >
        {categories.map((category, index) => {
          const title = getLocalizedText(
            category.name,
            category.name_te,
            activeLang
          );

          return (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{
                duration: 0.36,
                delay: Math.min(index * 0.035, 0.35),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="shrink-0"
            >
              <Link
                href={`/categories?category=${encodeURIComponent(category.id)}`}
                className="group flex w-28 flex-col items-center rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-3.5 text-center shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(16,185,129,0.12)] md:w-32"
              >
                <CategoryCircleImage
                  src={category.image_url ?? category.icon_url}
                  alt={title}
                />
                <span className="mt-2.5 line-clamp-2 min-h-[2.25rem] text-[13px] leading-snug font-medium text-[#0F172A] transition-colors group-hover:text-[#059669]">
                  {title}
                </span>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
