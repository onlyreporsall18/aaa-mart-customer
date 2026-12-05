"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, Clock, Leaf, Minus, Plus, ShieldCheck } from "lucide-react";
import { getDiscountPercent, resolveProductOptions } from "@/lib/catalog-utils";
import { cn, formatCurrency } from "@/lib/utils";
import { buildCartItemId, useCartStore } from "@/store/useCartStore";
import { getLocalizedText, useLanguageStore } from "@/store/useLanguageStore";
import type { Product, ProductVariant } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/product/ProductImage";
import { ProductCard } from "@/components/product/ProductCard";

interface ProductDetailViewProps {
  product: Product;
  variants: ProductVariant[];
  relatedProducts: Product[];
}

export function ProductDetailView({
  product,
  variants,
  relatedProducts,
}: ProductDetailViewProps) {
  const options = React.useMemo(
    () => resolveProductOptions(product, variants),
    [product, variants]
  );

  const [selectedLabel, setSelectedLabel] = React.useState<string>(
    options[0].label
  );

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const items = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state._hasHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);

  const activeOption =
    options.find((o) => o.label === selectedLabel) ?? options[0];
  const discountPercent = getDiscountPercent(
    activeOption.price,
    activeOption.mrp
  );
  const savingsAmount = Math.max(0, activeOption.mrp - activeOption.price);

  const primaryTitle = getLocalizedText(
    product.name,
    product.name_te,
    activeLang
  );
  const secondaryTitle =
    activeLang === "en" ? product.name_te : product.name;

  const cartItemId = buildCartItemId(product.id, activeOption.label);
  const currentQty = cartHydrated
    ? items.find((i) => i.id === cartItemId)?.quantity ?? 0
    : 0;

  const inStock = product.in_stock !== false && activeOption.inStock;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-5 md:px-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]"
      >
        <Link href="/" className="hover:text-[#0F172A]">
          {activeLang === "te" ? "హోమ్" : "Home"}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        {product.category_id && (
          <>
            <Link
              href={`/categories?category=${encodeURIComponent(product.category_id)}`}
              className="hover:text-[#0F172A]"
            >
              {product.category_name || product.category_id}
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </>
        )}
        <span className="truncate font-medium text-[#0F172A]">
          {primaryTitle}
        </span>
      </nav>

      {/* Main 2-Column Product Detail Card */}
      <div className="grid gap-6 rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-6 lg:grid-cols-12 lg:gap-10 lg:p-8">
        {/* Left Studio Image Column */}
        <div className="lg:col-span-5">
          <div className="relative">
            <ProductImage
              src={activeOption.imageUrl ?? product.image_url}
              alt={primaryTitle}
              priority
              className="aspect-square rounded-3xl"
              iconSizeClass="size-16"
            />
            {discountPercent > 0 && inStock && (
              <span className="absolute top-4 left-4 rounded-full bg-[#ECFDF5] px-3 py-1 font-heading text-xs font-bold text-[#065F46]">
                {discountPercent}% OFF
              </span>
            )}
          </div>
        </div>

        {/* Right Info & Variant Selector Column */}
        <div className="flex flex-col justify-between gap-6 lg:col-span-7">
          <div className="flex flex-col gap-4">
            {/* Badges & Delivery Row */}
            <div className="flex flex-wrap items-center gap-2">
              {product.brand && (
                <Badge className="bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
                  {product.brand}
                </Badge>
              )}
              {product.is_organic && (
                <Badge className="gap-1 bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#065F46]">
                  <Leaf className="size-3" aria-hidden="true" />
                  <span>Organic</span>
                </Badge>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
                <Clock className="size-3.5 text-[#10B981]" aria-hidden="true" />
                <span>{product.delivery_time_mins ?? 15} mins delivery</span>
              </span>
            </div>

            {/* Title */}
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-2xl leading-tight font-extrabold text-[#0F172A] sm:text-3xl">
                {primaryTitle}
              </h1>
              {secondaryTitle && secondaryTitle !== primaryTitle && (
                <p className="font-telugu text-sm text-[#64748B]">
                  {secondaryTitle}
                </p>
              )}
            </div>

            {/* Pack / Variant Selector Chips */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-bold tracking-wide text-[#64748B] uppercase">
                {activeLang === "te"
                  ? "ప్యాక్ పరిమాణం ఎంచుకోండి"
                  : "Select Pack / Weight"}
              </span>

              <div className="flex flex-wrap gap-2.5">
                {options.map((option) => {
                  const isSelected = option.label === activeOption.label;
                  const optDiscount = getDiscountPercent(
                    option.price,
                    option.mrp
                  );
                  return (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => setSelectedLabel(option.label)}
                      className={cn(
                        "flex min-w-[92px] cursor-pointer flex-col items-start gap-0.5 rounded-2xl border px-3.5 py-2.5 text-left transition-colors",
                        isSelected
                          ? "border-[#10B981] bg-[#ECFDF5]/60 ring-1 ring-[#10B981]"
                          : "border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC]"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-heading text-xs font-bold text-[#0F172A]">
                          {option.label}
                        </span>
                        {optDiscount > 0 && (
                          <span className="text-[10px] font-bold text-[#10B981]">
                            -{optDiscount}%
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-heading text-sm font-extrabold text-[#0F172A]">
                          {formatCurrency(option.price)}
                        </span>
                        {option.mrp > option.price && (
                          <span className="text-[11px] text-[#64748B] line-through">
                            {formatCurrency(option.mrp)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price & Add to Cart Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-heading text-2xl font-extrabold text-[#0F172A]">
                    {formatCurrency(activeOption.price)}
                  </span>
                  {activeOption.mrp > activeOption.price && (
                    <span className="text-sm text-[#64748B] line-through">
                      {formatCurrency(activeOption.mrp)}
                    </span>
                  )}
                </div>
                {savingsAmount > 0 ? (
                  <span className="text-xs font-semibold text-[#10B981]">
                    {activeLang === "te"
                      ? `మీరు ${formatCurrency(savingsAmount)} ఆదా చేస్తారు`
                      : `You save ${formatCurrency(savingsAmount)}`}
                  </span>
                ) : (
                  <span className="text-xs text-[#64748B]">
                    Inclusive of all taxes
                  </span>
                )}
              </div>

              {!inStock ? (
                <span className="inline-flex h-11 items-center rounded-full bg-[#FEF2F2] px-5 font-heading text-sm font-bold text-[#EF4444]">
                  {activeLang === "te" ? "స్టాక్ లేదు" : "Out of Stock"}
                </span>
              ) : currentQty > 0 ? (
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F172A] px-2 text-[#FFFFFF]">
                    <button
                      type="button"
                      onClick={() => decrementItem(cartItemId)}
                      aria-label="Decrease quantity"
                      className="flex size-8 cursor-pointer items-center justify-center rounded-full hover:bg-[#FFFFFF]/15"
                    >
                      <Minus className="size-4" strokeWidth={2.25} />
                    </button>
                    <span className="min-w-[24px] text-center font-heading text-sm font-bold">
                      {currentQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => incrementItem(cartItemId)}
                      aria-label="Increase quantity"
                      className="flex size-8 cursor-pointer items-center justify-center rounded-full hover:bg-[#FFFFFF]/15"
                    >
                      <Plus className="size-4" strokeWidth={2.25} />
                    </button>
                  </div>

                  <Link
                    href="/cart"
                    className="inline-flex h-11 items-center rounded-full bg-[#10B981] px-5 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#059669]"
                  >
                    {activeLang === "te" ? "కార్ట్ చూడండి" : "Go to Cart"}
                  </Link>
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() =>
                    addItem({
                      productId: product.id,
                      variantId: activeOption.variantId,
                      name: product.name,
                      name_te: product.name_te,
                      image_url: activeOption.imageUrl ?? product.image_url,
                      packLabel: activeOption.label,
                      price: activeOption.price,
                      mrp: activeOption.mrp,
                    })
                  }
                  className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#0F172A] px-7 font-heading text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
                >
                  {activeLang === "te" ? "కార్ట్‌లో వేయండి" : "Add to Cart"}
                </motion.button>
              )}
            </div>

            {/* Description & Product Details */}
            {product.description && (
              <div className="flex flex-col gap-1.5 pt-1">
                <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                  {activeLang === "te" ? "ఉత్పత్తి వివరాలు" : "Product Details"}
                </h2>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {product.description}
                </p>
              </div>
            )}

            <dl className="grid grid-cols-1 gap-2.5 border-t border-[#E2E8F0] pt-4 text-xs sm:grid-cols-3">
              {product.shelf_life && (
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="font-semibold text-[#64748B]">Shelf Life</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {product.shelf_life}
                  </dd>
                </div>
              )}
              {product.storage && (
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="font-semibold text-[#64748B]">Storage</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {product.storage}
                  </dd>
                </div>
              )}
              {product.source && (
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <dt className="font-semibold text-[#64748B]">Sourced From</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {product.source}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <ShieldCheck
                className="size-4 text-[#10B981]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                100% quality checked before dispatch in Amalapuram · Easy COD
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section aria-labelledby="related-products-heading" className="flex flex-col gap-4">
          <h2
            id="related-products-heading"
            className="font-heading text-lg font-extrabold text-[#0F172A]"
          >
            {activeLang === "te" ? "ఇదే వర్గంలో మరిన్ని" : "Similar Products"}
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-4 xl:grid-cols-5">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
