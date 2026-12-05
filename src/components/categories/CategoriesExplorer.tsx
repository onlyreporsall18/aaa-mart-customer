"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpDown, LayoutGrid, PackageSearch, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { getLocalizedText, useLanguageStore } from "@/store/useLanguageStore";
import type { Category, Product, Subcategory } from "@/types/database";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";

const PAGE_SIZE = 24;

type SortOption = "popular" | "price_asc" | "price_desc" | "discount";

interface CategoriesExplorerProps {
  categories: Category[];
  subcategories: Subcategory[];
}

function SubcategoryThumb({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div className="flex size-10 items-center justify-center rounded-xl bg-[#F8FAFC] text-[#10B981]">
        <LayoutGrid className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="flex size-10 items-center justify-center overflow-hidden rounded-xl bg-[#F8FAFC] p-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full rounded-lg object-cover"
      />
    </div>
  );
}

export function CategoriesExplorer({
  categories,
  subcategories,
}: CategoriesExplorerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedCategoryId = searchParams.get("category") ?? "";
  const selectedSubcategoryId = searchParams.get("subcategory") ?? "";
  const searchQuery = searchParams.get("q") ?? "";
  const sortParam = (searchParams.get("sort") as SortOption) || "popular";

  const [products, setProducts] = React.useState<Product[]>([]);
  const [totalCount, setTotalCount] = React.useState<number>(0);
  const [isInitialLoading, setIsInitialLoading] = React.useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = React.useState<boolean>(false);

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const activeCategory = React.useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  );

  // Derive visible subcategories for the active main category (or top subcategories if none)
  const visibleSubcategories = React.useMemo(() => {
    if (!selectedCategoryId) {
      return [];
    }
    return subcategories.filter(
      (sub) => sub.category_id === selectedCategoryId
    );
  }, [subcategories, selectedCategoryId]);

  const updateUrlParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.push(qs ? `/categories?${qs}` : "/categories", { scroll: false });
    },
    [router, searchParams]
  );

  const fetchBatch = React.useCallback(
    async (offset: number, append: boolean) => {
      const supabase = createClient();
      let query = supabase
        .from("products")
        .select("*", { count: "exact" })
        .eq("is_active", true);

      if (selectedCategoryId) {
        query = query.eq("category_id", selectedCategoryId);
      }

      if (selectedSubcategoryId) {
        query = query.eq("subcategory_id", selectedSubcategoryId);
      }

      if (searchQuery.trim().length > 0) {
        const escaped = searchQuery.trim().replace(/[%_]/g, "");
        query = query.or(
          `name.ilike.%${escaped}%,name_te.ilike.%${escaped}%,brand.ilike.%${escaped}%`
        );
      }

      if (sortParam === "price_asc") {
        query = query.order("price", { ascending: true });
      } else if (sortParam === "price_desc") {
        query = query.order("price", { ascending: false });
      } else if (sortParam === "discount") {
        query = query.order("discount_percentage", { ascending: false });
      } else {
        query = query
          .order("is_bestseller", { ascending: false })
          .order("discount_percentage", { ascending: false })
          .order("name", { ascending: true });
      }

      const { data, count, error } = await query.range(
        offset,
        offset + PAGE_SIZE - 1
      );

      if (error || !data) {
        return { rows: [] as Product[], count: 0 };
      }

      return {
        rows: data as Product[],
        count: count ?? (append ? 0 : data.length),
      };
    },
    [selectedCategoryId, selectedSubcategoryId, searchQuery, sortParam]
  );

  // Fetch initial 24-product batch whenever filters or sort change
  React.useEffect(() => {
    let cancelled = false;

    async function loadFirstPage() {
      setIsInitialLoading(true);
      const { rows, count } = await fetchBatch(0, false);
      if (cancelled) return;
      setProducts(rows);
      setTotalCount(count);
      setIsInitialLoading(false);
    }

    loadFirstPage();

    return () => {
      cancelled = true;
    };
  }, [fetchBatch]);

  async function handleLoadMore() {
    if (isLoadingMore || products.length >= totalCount) return;
    setIsLoadingMore(true);
    const { rows, count } = await fetchBatch(products.length, true);
    setProducts((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      const uniqueNext = rows.filter((p) => !seen.has(p.id));
      return [...prev, ...uniqueNext];
    });
    if (count > 0) setTotalCount(count);
    setIsLoadingMore(false);
  }

  const hasMore = products.length < totalCount;
  const remainingCount = Math.max(0, totalCount - products.length);

  const headingTitle = searchQuery.trim()
    ? `${activeLang === "te" ? "వెతుకులాట" : "Search"}: "${searchQuery.trim()}"`
    : activeCategory
      ? getLocalizedText(
          activeCategory.name,
          activeCategory.name_te,
          activeLang
        )
      : activeLang === "te"
        ? "అన్ని ఉత్పత్తులు"
        : "All Products";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-0 py-3 md:px-6 md:py-6">
      {/* Mobile Main Category Horizontal Pill Bar */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 md:hidden">
        <button
          type="button"
          onClick={() =>
            updateUrlParams({ category: null, subcategory: null })
          }
          className={cn(
            "shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
            !selectedCategoryId
              ? "bg-[#0F172A] text-[#FFFFFF]"
              : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
          )}
        >
          {activeLang === "te" ? "అన్నీ" : "All"}
        </button>

        {categories.map((cat) => {
          const active = cat.id === selectedCategoryId;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                updateUrlParams({ category: cat.id, subcategory: null })
              }
              className={cn(
                "shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-[#0F172A] text-[#FFFFFF]"
                  : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
              )}
            >
              {getLocalizedText(cat.name, cat.name_te, activeLang)}
            </button>
          );
        })}
      </div>

      {/* Main Responsive Layout: Split-screen on Mobile, 240px Sidebar + 4-Col Grid on Desktop */}
      <div className="flex items-start md:gap-6">
        {/* Desktop Sidebar (240px) */}
        <aside
          aria-label="Categories sidebar"
          className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-60 shrink-0 flex-col gap-1 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 md:flex"
        >
          <button
            type="button"
            onClick={() =>
              updateUrlParams({ category: null, subcategory: null })
            }
            className={cn(
              "relative flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-colors",
              !selectedCategoryId
                ? "bg-[#ECFDF5] text-[#065F46]"
                : "text-[#0F172A] hover:bg-[#F8FAFC]"
            )}
          >
            {!selectedCategoryId && (
              <span
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#10B981]"
              />
            )}
            <span>{activeLang === "te" ? "అన్ని వర్గాలు" : "All Categories"}</span>
          </button>

          {categories.map((cat) => {
            const isCatActive = cat.id === selectedCategoryId;
            const catSubs = isCatActive
              ? subcategories.filter((sub) => sub.category_id === cat.id)
              : [];

            return (
              <div key={cat.id} className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    updateUrlParams({ category: cat.id, subcategory: null })
                  }
                  className={cn(
                    "relative flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors",
                    isCatActive && !selectedSubcategoryId
                      ? "bg-[#ECFDF5] text-[#065F46]"
                      : isCatActive
                        ? "bg-[#F8FAFC] text-[#0F172A]"
                        : "text-[#0F172A] hover:bg-[#F8FAFC]"
                  )}
                >
                  {isCatActive && !selectedSubcategoryId && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#10B981]"
                    />
                  )}
                  <span className="line-clamp-2">
                    {getLocalizedText(cat.name, cat.name_te, activeLang)}
                  </span>
                </button>

                {isCatActive && catSubs.length > 0 && (
                  <div className="ml-3 flex flex-col gap-0.5 border-l border-[#E2E8F0] pl-2">
                    {catSubs.map((sub) => {
                      const isSubActive = sub.id === selectedSubcategoryId;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            updateUrlParams({
                              category: cat.id,
                              subcategory: sub.id,
                            })
                          }
                          className={cn(
                            "relative flex w-full cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors",
                            isSubActive
                              ? "bg-[#ECFDF5] font-semibold text-[#065F46]"
                              : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                          )}
                        >
                          {isSubActive && (
                            <span
                              aria-hidden="true"
                              className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-[#10B981]"
                            />
                          )}
                          <span className="line-clamp-2">
                            {getLocalizedText(
                              sub.name,
                              sub.name_te,
                              activeLang
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        {/* Mobile Left Sub-Category Rail (25% width) + Right Grid Wrapper */}
        <div className="flex min-w-0 flex-1 items-start">
          {/* Mobile 25% Left Sub-Category Rail */}
          <aside
            aria-label="Subcategories rail"
            className="sticky top-[116px] flex max-h-[calc(100dvh-11rem)] w-1/4 min-w-[88px] max-w-[116px] shrink-0 flex-col divide-y divide-[#E2E8F0] overflow-y-auto border-r border-[#E2E8F0] bg-[#FFFFFF] md:hidden"
          >
            {visibleSubcategories.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => updateUrlParams({ subcategory: null })}
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center gap-1.5 px-1.5 py-3 text-center text-[11px] font-semibold transition-colors",
                    !selectedSubcategoryId
                      ? "bg-[#ECFDF5]/80 text-[#065F46]"
                      : "text-[#64748B]"
                  )}
                >
                  {!selectedSubcategoryId && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#10B981]"
                    />
                  )}
                  <div className="flex size-10 items-center justify-center rounded-xl bg-[#F8FAFC] text-[#10B981]">
                    <LayoutGrid className="size-4" strokeWidth={1.75} />
                  </div>
                  <span className="line-clamp-2 leading-tight">
                    {activeLang === "te" ? "అన్నీ" : "All"}
                  </span>
                </button>

                {visibleSubcategories.map((sub) => {
                  const isSubActive = sub.id === selectedSubcategoryId;
                  const subName = getLocalizedText(
                    sub.name,
                    sub.name_te,
                    activeLang
                  );
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => updateUrlParams({ subcategory: sub.id })}
                      className={cn(
                        "relative flex cursor-pointer flex-col items-center gap-1.5 px-1.5 py-3 text-center text-[11px] font-semibold transition-colors",
                        isSubActive
                          ? "bg-[#ECFDF5]/80 text-[#065F46]"
                          : "text-[#64748B]"
                      )}
                    >
                      {isSubActive && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#10B981]"
                        />
                      )}
                      <SubcategoryThumb src={sub.icon_url} alt={subName} />
                      <span className="line-clamp-2 leading-tight">
                        {subName}
                      </span>
                    </button>
                  );
                })}
              </>
            ) : (
              /* When viewing "All Categories" on mobile, rail acts as quick category switcher */
              categories.slice(0, 14).map((cat) => {
                const catName = getLocalizedText(
                  cat.name,
                  cat.name_te,
                  activeLang
                );
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      updateUrlParams({ category: cat.id, subcategory: null })
                    }
                    className="relative flex cursor-pointer flex-col items-center gap-1.5 px-1.5 py-3 text-center text-[11px] font-medium text-[#64748B] hover:bg-[#F8FAFC]"
                  >
                    <SubcategoryThumb
                      src={cat.image_url ?? cat.icon_url}
                      alt={catName}
                    />
                    <span className="line-clamp-2 leading-tight">
                      {catName}
                    </span>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right Product Grid Area (75% on mobile, full remaining width on desktop) */}
          <div className="flex min-w-0 flex-1 flex-col gap-3 px-2.5 pb-6 md:gap-4 md:px-0">
            {/* Header & Sort Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 md:px-4">
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <h1 className="truncate font-heading text-base font-extrabold text-[#0F172A] md:text-lg">
                    {headingTitle}
                  </h1>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => updateUrlParams({ q: null })}
                      aria-label="Clear search filter"
                      className="inline-flex size-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A]"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
                <span className="text-xs text-[#64748B]">
                  {isInitialLoading
                    ? activeLang === "te"
                      ? "లోడ్ అవుతోంది..."
                      : "Loading products..."
                    : `${totalCount} ${activeLang === "te" ? "ఉత్పత్తులు" : "products"}`}
                </span>
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-1.5">
                <ArrowUpDown
                  className="size-3.5 text-[#64748B]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <label htmlFor="catalog-sort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="catalog-sort"
                  value={sortParam}
                  onChange={(e) =>
                    updateUrlParams({ sort: e.target.value as SortOption })
                  }
                  className="h-9 cursor-pointer rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] focus:border-[#10B981] focus:outline-none"
                >
                  <option value="popular">
                    {activeLang === "te" ? "ప్రజాదరణ పొందినవి" : "Popular"}
                  </option>
                  <option value="price_asc">
                    {activeLang === "te"
                      ? "ధర: తక్కువ నుండి ఎక్కువ"
                      : "Price: Low to High"}
                  </option>
                  <option value="price_desc">
                    {activeLang === "te"
                      ? "ధర: ఎక్కువ నుండి తక్కువ"
                      : "Price: High to Low"}
                  </option>
                  <option value="discount">
                    {activeLang === "te" ? "అధిక తగ్గింపు" : "Biggest Discount"}
                  </option>
                </select>
              </div>
            </div>

            {/* Grid Content */}
            {isInitialLoading ? (
              <ProductGridSkeleton
                count={8}
                className="grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 md:gap-4"
              />
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-6 py-14 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-[#F8FAFC] text-[#64748B]">
                  <PackageSearch className="size-7" strokeWidth={1.5} />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="font-heading text-base font-bold text-[#0F172A]">
                    {activeLang === "te"
                      ? "ఉత్పత్తులు కనుగొనబడలేదు"
                      : "No matching products"}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {activeLang === "te"
                      ? "మరో వర్గం లేదా వెతుకులాట ప్రయత్నించండి."
                      : "Try clearing filters or browsing all categories."}
                  </p>
                </div>
                <Link
                  href="/categories"
                  className="inline-flex h-10 items-center rounded-full bg-[#0F172A] px-5 font-heading text-xs font-bold text-[#FFFFFF]"
                >
                  {activeLang === "te" ? "అన్నీ చూడండి" : "Reset Filters"}
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 md:gap-4">
                  {products.map((product, index) => (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 18, scale: 0.98 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.08 }}
                      transition={{
                        duration: 0.36,
                        delay: (index % 8) * 0.035,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="h-full"
                    >
                      <ProductCard product={product} />
                    </motion.div>
                  ))}
                </div>

                {/* Pagination / Load More (24 items per batch) */}
                {hasMore && (
                  <div className="flex flex-col items-center gap-2 pt-3">
                    <button
                      type="button"
                      disabled={isLoadingMore}
                      onClick={handleLoadMore}
                      className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-[#FFFFFF] px-7 font-heading text-xs font-bold text-[#0F172A] transition-colors hover:border-[#0F172A] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isLoadingMore
                        ? activeLang === "te"
                          ? "లోడ్ అవుతోంది..."
                          : "Loading more..."
                        : activeLang === "te"
                          ? `మరిన్ని చూడండి (${remainingCount})`
                          : `Load More (${remainingCount} remaining)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
