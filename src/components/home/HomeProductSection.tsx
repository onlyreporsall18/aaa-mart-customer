"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLanguageStore } from "@/store/useLanguageStore";
import type { Product } from "@/types/database";
import { ProductCard } from "@/components/product/ProductCard";
import {
  FadeUp,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";

interface HomeProductSectionProps {
  id: string;
  titleEn: string;
  titleTe: string;
  subtitleEn?: string;
  subtitleTe?: string;
  href: string;
  products: Product[];
}

export function HomeProductSection({
  id,
  titleEn,
  titleTe,
  subtitleEn,
  subtitleTe,
  href,
  products,
}: HomeProductSectionProps) {
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  if (products.length === 0) return null;

  const title = activeLang === "te" ? titleTe : titleEn;
  const subtitle = activeLang === "te" ? subtitleTe : subtitleEn;

  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <FadeUp inView y={16}>
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2
              id={id}
              className="font-heading text-xl font-bold tracking-[-0.03em] text-[#0F172A] sm:text-2xl"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#64748B] sm:text-sm">{subtitle}</p>
            )}
          </div>

          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline sm:text-sm"
          >
            <span>{activeLang === "te" ? "అన్నీ చూడండి" : "See all"}</span>
            <ArrowRight
              className="size-3.5"
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>
        </div>
      </FadeUp>

      <StaggerGrid className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 sm:gap-x-6">
        {products.map((product) => (
          <StaggerItem key={product.id} className="h-full">
            <ProductCard product={product} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </section>
  );
}
