"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Package, Search, ShoppingBag, User, X } from "lucide-react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";
import {
  getLocalizedText,
  UI_COPY,
  useLanguageStore,
} from "@/store/useLanguageStore";

interface QuickSearchProduct {
  id: string;
  name: string;
  name_te: string | null;
  image_url: string | null;
  price: number;
  unit: string | null;
  pack_size: string | null;
}

function ProductSearchThumbnail({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F7F9F8] text-[#64748B]">
        <Package className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F7F9F8]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-full w-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function Navbar() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<QuickSearchProduct[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [authUser, setAuthUser] = React.useState<SupabaseUser | null>(null);

  const searchContainerRef = React.useRef<HTMLDivElement>(null);

  const items = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state._hasHydrated);
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);

  const activeLang = langHydrated ? language : "en";
  const copy = UI_COPY[activeLang];
  const { itemCount, itemTotal } = React.useMemo(
    () => computeCartTotals(cartHydrated ? items : []),
    [cartHydrated, items]
  );

  React.useEffect(() => {
    const supabase = createClient();
    let active = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active) setAuthUser(data.user ?? null);
      })
      .catch(() => {
        if (active) setAuthUser(null);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setAuthUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsSearching(true);
      try {
        const supabase = createClient();
        const escaped = trimmed.replace(/[%_]/g, "");
        const { data, error } = await supabase
          .from("products")
          .select("id,name,name_te,image_url,price,unit,pack_size")
          .eq("is_active", true)
          .or(`name.ilike.%${escaped}%,name_te.ilike.%${escaped}%`)
          .limit(6);

        if (cancelled) return;
        if (!error && data) {
          setResults(data as QuickSearchProduct[]);
        } else {
          setResults([]);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  React.useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function navigateToSearch(rawQuery: string) {
    const trimmed = rawQuery.trim();
    setDropdownOpen(false);
    if (!trimmed) {
      router.push("/categories");
      return;
    }
    router.push(`/categories?q=${encodeURIComponent(trimmed)}`);
  }

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    navigateToSearch(query);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      if (e.nativeEvent.isComposing || e.keyCode === 229) {
        return;
      }
    }
  }

  const userInitial =
    authUser?.user_metadata?.full_name?.[0]?.toUpperCase() ??
    authUser?.email?.[0]?.toUpperCase() ??
    null;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white/95 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
      <div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between gap-2.5 px-4 sm:gap-4 sm:px-8">
        {/* Left: Compact AAA Mart Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
        >
          <div className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#059669] to-[#10B981] text-[#FFFFFF] shadow-xs transition-transform duration-200 group-hover:scale-95">
            <svg
              viewBox="0 0 28 28"
              fill="none"
              className="size-4.5"
              aria-hidden="true"
            >
              <path
                d="M10.2 9.2C10.2 7.1 11.9 5.5 14 5.5C16.1 5.5 17.8 7.1 17.8 9.2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M7.2 10.2H20.8L22 21.3C22.1 22.3 21.3 23.2 20.3 23.2H7.7C6.7 23.2 5.9 22.3 6 21.3L7.2 10.2Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M11.1 19.6L14 12.9L16.9 19.6M12.1 17.6H15.9"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="hidden font-heading text-base font-bold tracking-[-0.025em] text-[#0F172A] sm:inline">
            AAA Mart
          </span>
        </Link>

        {/* Center: Slim Rounded-Full Search Bar (Single-Row Mobile & Desktop) */}
        <div
          ref={searchContainerRef}
          className="relative min-w-0 flex-1 max-w-md"
        >
          <form onSubmit={handleSearchSubmit} role="search">
            <label htmlFor="global-search" className="sr-only">
              {copy.searchLabel}
            </label>
            <div className="flex h-9 items-center gap-2 rounded-full border border-slate-200/80 bg-[#F7F9F8] px-3.5 transition-colors focus-within:border-[#10B981] focus-within:bg-[#FFFFFF]">
              <Search
                className="size-3.5 shrink-0 text-[#64748B]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                id="global-search"
                type="search"
                value={query}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setQuery(nextValue);
                  if (nextValue.trim().length < 2) {
                    setResults([]);
                    setIsSearching(false);
                    setDropdownOpen(false);
                  } else {
                    setDropdownOpen(true);
                  }
                }}
                onFocus={() => {
                  if (query.trim().length >= 2) setDropdownOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={copy.searchPlaceholder}
                autoComplete="off"
                className="w-full min-w-0 bg-transparent text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setResults([]);
                    setIsSearching(false);
                    setDropdownOpen(false);
                  }}
                  aria-label="Clear search"
                  className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-slate-200/70 hover:text-[#0F172A]"
                >
                  <X className="size-3" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </form>

          {dropdownOpen && query.trim().length >= 2 && (
            <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-[#FFFFFF] shadow-xl">
              {isSearching ? (
                <div className="px-4 py-3 text-xs text-[#64748B]">
                  Searching...
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#64748B]">
                  {copy.noSearchResults}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {results.map((item) => {
                    const title = getLocalizedText(
                      item.name,
                      item.name_te,
                      activeLang
                    );
                    const pack = item.pack_size || item.unit || "";
                    return (
                      <li key={item.id}>
                        <Link
                          href={`/product/${item.id}`}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-[#F7F9F8]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <ProductSearchThumbnail
                              src={item.image_url}
                              alt={title}
                            />
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-xs font-semibold text-[#0F172A]">
                                {title}
                              </span>
                              {pack && (
                                <span className="text-[11px] text-[#64748B]">
                                  {pack}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 font-heading text-xs font-bold text-[#0F172A]">
                            {formatCurrency(item.price)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToSearch(query)}
                      className="flex w-full cursor-pointer items-center justify-center bg-[#F7F9F8] px-4 py-2 text-xs font-semibold text-[#059669] hover:bg-[#ECFDF5]"
                    >
                      {copy.viewAllResults} &ldquo;{query.trim()}&rdquo;
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right: Compact Cart Button + Profile Icon Button (Always /profile) */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/cart"
            aria-label={copy.cart}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-3 text-xs font-semibold text-[#FFFFFF] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1E293B]"
          >
            <ShoppingBag
              className="size-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{copy.cart}</span>
            {itemCount > 0 ? (
              <motion.span
                key={itemCount}
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] px-2 py-0.5 font-heading text-[11px] font-bold text-[#FFFFFF]"
              >
                <span>{itemCount}</span>
                <span className="hidden md:inline">·</span>
                <span className="hidden md:inline">
                  {formatCurrency(itemTotal)}
                </span>
              </motion.span>
            ) : (
              <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-white/15 font-heading text-[10px] font-bold text-[#FFFFFF]">
                0
              </span>
            )}
          </Link>

          <Link
            href="/profile"
            aria-label={copy.account}
            className="inline-flex h-9 min-w-[36px] items-center justify-center gap-1.5 rounded-full border border-slate-200/80 bg-[#FFFFFF] px-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F7F9F8] sm:px-3"
          >
            {authUser ? (
              <span className="flex size-5 items-center justify-center rounded-full bg-[#ECFDF5] font-heading text-[11px] font-bold text-[#065F46]">
                {userInitial ?? "U"}
              </span>
            ) : (
              <User
                className="size-4 text-[#0F172A]"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <span className="hidden md:inline">{copy.account}</span>
          </Link>
        </div>
      </div>

      {/* Single accessible status announcer for cart updates */}
      <span role="status" aria-atomic="true" className="sr-only">
        {itemCount} {itemCount === 1 ? "item" : "items"} in cart
      </span>
    </header>
  );
}
