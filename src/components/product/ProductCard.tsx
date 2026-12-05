"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Minus, Plus } from "lucide-react";
import { getDiscountPercent, resolveProductOptions } from "@/lib/catalog-utils";
import { cn, formatCurrency } from "@/lib/utils";
import { buildCartItemId, useCartStore } from "@/store/useCartStore";
import { getLocalizedText, useLanguageStore } from "@/store/useLanguageStore";
import type { Product } from "@/types/database";
import { ProductImage } from "@/components/product/ProductImage";
import { VariantSheet } from "@/components/product/VariantSheet";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  priority = false,
  className,
}: ProductCardProps) {
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const items = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state._hasHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);

  const options = React.useMemo(
    () => resolveProductOptions(product),
    [product]
  );
  const primaryOption = options[0];
  const hasMultipleOptions = options.length > 1;

  const primaryCartId = buildCartItemId(product.id, primaryOption.label);
  const primaryQty = cartHydrated
    ? items.find((i) => i.id === primaryCartId)?.quantity ?? 0
    : 0;
  const totalProductQty = cartHydrated
    ? items
        .filter((i) => i.productId === product.id)
        .reduce((sum, i) => sum + i.quantity, 0)
    : 0;

  const localizedName = getLocalizedText(
    product.name,
    product.name_te,
    activeLang
  );
  const discountPercent = getDiscountPercent(
    primaryOption.price,
    primaryOption.mrp
  );
  const inStock = product.in_stock !== false && primaryOption.inStock;

  const ctaStateKey = !inStock
    ? "sold-out"
    : totalProductQty > 0
      ? primaryQty > 0
        ? "stepper"
        : "multi-added"
      : "add";

  return (
    <>
      <article
        className={cn(
          "group flex h-full flex-col justify-between gap-3 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-3.5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(16,185,129,0.12)]",
          className
        )}
      >
        <div className="flex flex-col gap-2.5">
          {/* Edge-to-Edge Full-Bleed Image Container */}
          <Link
            href={`/product/${product.id}`}
            className="relative block rounded-[18px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
          >
            <ProductImage
              src={product.image_url}
              alt={localizedName}
              priority={priority}
              className="bg-[#F7F9F8]"
            />

            {discountPercent > 0 && inStock && (
              <span className="absolute top-2.5 left-2.5 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] px-2.5 py-1 text-[11px] font-semibold text-[#FFFFFF] shadow-sm">
                {discountPercent}% OFF
              </span>
            )}

            {!inStock && (
              <span className="absolute top-2.5 left-2.5 rounded-full bg-[#FFFFFF]/95 px-2.5 py-1 text-[11px] font-semibold text-[#EF4444] shadow-sm">
                {activeLang === "te" ? "స్టాక్ లేదు" : "Out of Stock"}
              </span>
            )}
          </Link>

          {/* Subtle Pack Size & Title */}
          <div className="flex flex-col gap-0.5 px-0.5">
            {hasMultipleOptions ? (
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="inline-flex w-fit cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-500 transition-colors hover:text-[#0F172A]"
              >
                <span className="truncate">{primaryOption.label}</span>
                <ChevronDown
                  className="size-3 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <span className="text-[11px] font-medium text-slate-500">
                {primaryOption.label}
              </span>
            )}

            <Link
              href={`/product/${product.id}`}
              className="line-clamp-2 min-h-[2.5rem] text-[14px] leading-snug font-semibold text-[#0F172A] transition-colors hover:text-[#10B981]"
            >
              {localizedName}
            </Link>
          </div>
        </div>

        {/* Bottom Price & Animated Add / Stepper Pill */}
        <div className="flex items-center justify-between gap-2 px-0.5 pt-0.5">
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-[16px] font-bold tracking-tight text-[#0F172A]">
              {formatCurrency(primaryOption.price)}
            </span>
            {primaryOption.mrp > primaryOption.price && (
              <span className="text-xs text-slate-400 line-through">
                {formatCurrency(primaryOption.mrp)}
              </span>
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {ctaStateKey === "sold-out" ? (
              <motion.span
                key="sold-out"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="inline-flex h-8 items-center rounded-full bg-slate-100 px-3 text-[11px] font-medium text-slate-500"
              >
                {activeLang === "te" ? "లేదు" : "Sold out"}
              </motion.span>
            ) : ctaStateKey === "stepper" ? (
              <motion.div
                key="stepper"
                initial={{ scale: 0.82, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.82, opacity: 0 }}
                transition={{ type: "spring", stiffness: 460, damping: 24 }}
                className="inline-flex h-8 items-center gap-0.5 rounded-full bg-[#0F172A] px-1 text-[#FFFFFF] shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => decrementItem(primaryCartId)}
                  aria-label={`Remove one ${localizedName}`}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[#FFFFFF]/15"
                >
                  <Minus className="size-3" strokeWidth={2.25} />
                </button>
                <span className="min-w-[18px] text-center font-heading text-xs font-semibold">
                  {primaryQty}
                </span>
                <button
                  type="button"
                  onClick={() => incrementItem(primaryCartId)}
                  aria-label={`Add one more ${localizedName}`}
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[#FFFFFF]/15"
                >
                  <Plus className="size-3" strokeWidth={2.25} />
                </button>
              </motion.div>
            ) : ctaStateKey === "multi-added" ? (
              <motion.button
                key="multi-added"
                type="button"
                initial={{ scale: 0.82, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.82, opacity: 0 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 460, damping: 24 }}
                onClick={() => setSheetOpen(true)}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] px-3 font-heading text-xs font-semibold text-[#FFFFFF] shadow-sm"
              >
                <span>{totalProductQty}</span>
                <span>{activeLang === "te" ? "జోడించబడింది" : "Added"}</span>
              </motion.button>
            ) : (
              <motion.button
                key="add"
                type="button"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 460, damping: 24 }}
                onClick={() =>
                  addItem({
                    productId: product.id,
                    variantId: primaryOption.variantId,
                    name: product.name,
                    name_te: product.name_te,
                    image_url: primaryOption.imageUrl ?? product.image_url,
                    packLabel: primaryOption.label,
                    price: primaryOption.price,
                    mrp: primaryOption.mrp,
                  })
                }
                className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full bg-[#0F172A] px-4 text-xs font-semibold text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#1E293B]"
              >
                {activeLang === "te" ? "+ జోడించు" : "+ Add"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </article>

      {sheetOpen && (
        <VariantSheet
          product={product}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
        />
      )}
    </>
  );
}
