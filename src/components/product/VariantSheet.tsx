"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Clock, Minus, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  getDiscountPercent,
  resolveProductOptions,
  type ResolvedPackOption,
} from "@/lib/catalog-utils";
import { cn, formatCurrency } from "@/lib/utils";
import { buildCartItemId, useCartStore } from "@/store/useCartStore";
import { getLocalizedText, useLanguageStore } from "@/store/useLanguageStore";
import type { Product, ProductVariant } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ProductImage } from "@/components/product/ProductImage";

interface VariantSheetProps {
  product: Product;
  initialVariants?: ProductVariant[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VariantSheet({
  product,
  initialVariants,
  open,
  onOpenChange,
}: VariantSheetProps) {
  const [variants, setVariants] = React.useState<ProductVariant[]>(
    initialVariants ?? []
  );
  const [selectedLabel, setSelectedLabel] = React.useState<string | null>(null);

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const items = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state._hasHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);

  React.useEffect(() => {
    if (!open || initialVariants) return;

    let active = true;
    const supabase = createClient();
    supabase
      .from("product_variants")
      .select("*")
      .eq("product_id", product.id)
      .order("selling_price", { ascending: true })
      .then(({ data }) => {
        if (active && data) {
          setVariants(data as ProductVariant[]);
        }
      });

    return () => {
      active = false;
    };
  }, [open, product.id, initialVariants]);

  const options = React.useMemo(
    () => resolveProductOptions(product, variants),
    [product, variants]
  );

  const activeOption: ResolvedPackOption =
    options.find((opt) => opt.label === selectedLabel) ?? options[0];

  const localizedName = getLocalizedText(
    product.name,
    product.name_te,
    activeLang
  );

  const cartItemId = buildCartItemId(product.id, activeOption.label);
  const currentQty = cartHydrated
    ? items.find((i) => i.id === cartItemId)?.quantity ?? 0
    : 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[88dvh] w-full max-w-lg rounded-t-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-0 sm:mb-4 sm:rounded-3xl"
      >
        <SheetHeader className="border-b border-[#E2E8F0] px-5 pt-5 pb-4 text-left">
          <div className="flex items-start gap-3.5 pr-8">
            <ProductImage
              src={activeOption.imageUrl ?? product.image_url}
              alt={localizedName}
              className="aspect-square size-16 shrink-0 rounded-xl"
              iconSizeClass="size-6"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {product.brand && (
                <span className="text-[11px] font-semibold tracking-wide text-[#64748B] uppercase">
                  {product.brand}
                </span>
              )}
              <SheetTitle className="font-heading text-base leading-snug font-bold text-[#0F172A]">
                {localizedName}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-2 text-xs text-[#64748B]">
                <Clock className="size-3.5 text-[#10B981]" aria-hidden="true" />
                <span>
                  {product.delivery_time_mins ?? 15} mins delivery in Amalapuram
                </span>
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
              {activeLang === "te"
                ? "ప్యాక్ పరిమాణాన్ని ఎంచుకోండి"
                : "Select Pack Size"}
            </span>
            <Link
              href={`/product/${product.id}`}
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline"
            >
              <span>{activeLang === "te" ? "వివరాలు" : "Full Details"}</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            {options.map((option) => {
              const isSelected = option.label === activeOption.label;
              const discount = getDiscountPercent(option.price, option.mrp);
              const optCartId = buildCartItemId(product.id, option.label);
              const optQty = cartHydrated
                ? items.find((i) => i.id === optCartId)?.quantity ?? 0
                : 0;

              return (
                <div
                  key={option.label}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedLabel(option.label)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedLabel(option.label);
                    }
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors",
                    isSelected
                      ? "border-[#10B981] bg-[#ECFDF5]/60"
                      : "border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC]"
                  )}
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-sm font-bold text-[#0F172A]">
                        {option.label}
                      </span>
                      {discount > 0 && (
                        <Badge className="bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#065F46]">
                          {discount}% OFF
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-heading text-sm font-bold text-[#0F172A]">
                        {formatCurrency(option.price)}
                      </span>
                      {option.mrp > option.price && (
                        <span className="text-xs text-[#64748B] line-through">
                          {formatCurrency(option.mrp)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    {!option.inStock ? (
                      <span className="rounded-full bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#EF4444]">
                        Out of Stock
                      </span>
                    ) : optQty > 0 ? (
                      <div className="inline-flex h-9 items-center gap-1 rounded-full bg-[#0F172A] px-1.5 text-[#FFFFFF]">
                        <button
                          type="button"
                          onClick={() => decrementItem(optCartId)}
                          aria-label={`Decrease ${option.label} quantity`}
                          className="flex size-7 items-center justify-center rounded-full hover:bg-[#FFFFFF]/15"
                        >
                          <Minus className="size-3.5" strokeWidth={2.25} />
                        </button>
                        <span className="min-w-[20px] text-center font-heading text-xs font-bold">
                          {optQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementItem(optCartId)}
                          aria-label={`Increase ${option.label} quantity`}
                          className="flex size-7 items-center justify-center rounded-full hover:bg-[#FFFFFF]/15"
                        >
                          <Plus className="size-3.5" strokeWidth={2.25} />
                        </button>
                      </div>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() =>
                          addItem({
                            productId: product.id,
                            variantId: option.variantId,
                            name: product.name,
                            name_te: product.name_te,
                            image_url: option.imageUrl ?? product.image_url,
                            packLabel: option.label,
                            price: option.price,
                            mrp: option.mrp,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-[#0F172A] px-4 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
                      >
                        {activeLang === "te" ? "జోడించు" : "Add"}
                      </motion.button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Sheet Footer CTA */}
        <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
          <div className="flex flex-col">
            <span className="text-xs text-[#64748B]">
              {activeOption.label}
            </span>
            <span className="font-heading text-base font-extrabold text-[#0F172A]">
              {formatCurrency(activeOption.price)}
            </span>
          </div>

          {currentQty > 0 ? (
            <Link
              href="/cart"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#10B981] px-5 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#059669]"
            >
              {activeLang === "te" ? "కార్ట్‌కు వెళ్ళండి" : "View Cart"}
            </Link>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              disabled={!activeOption.inStock}
              onClick={() => {
                addItem({
                  productId: product.id,
                  variantId: activeOption.variantId,
                  name: product.name,
                  name_te: product.name_te,
                  image_url: activeOption.imageUrl ?? product.image_url,
                  packLabel: activeOption.label,
                  price: activeOption.price,
                  mrp: activeOption.mrp,
                });
              }}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#0F172A] px-5 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {activeLang === "te" ? "కార్ట్‌లో వేయండి" : "Add to Cart"}
            </motion.button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
