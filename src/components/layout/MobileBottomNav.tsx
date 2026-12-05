"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, LayoutGrid, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";
import { UI_COPY, useLanguageStore } from "@/store/useLanguageStore";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state._hasHydrated);
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);

  const activeLang = langHydrated ? language : "en";
  const copy = UI_COPY[activeLang];
  const { itemCount } = React.useMemo(
    () => computeCartTotals(cartHydrated ? items : []),
    [cartHydrated, items]
  );

  const tabs = [
    {
      href: "/",
      label: copy.home,
      icon: Home,
      isActive: pathname === "/",
    },
    {
      href: "/categories",
      label: copy.categories,
      icon: LayoutGrid,
      isActive:
        pathname.startsWith("/categories") || pathname.startsWith("/product"),
    },
    {
      href: "/cart",
      label: copy.cart,
      icon: ShoppingBag,
      isActive: pathname.startsWith("/cart"),
      badge: itemCount,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-[#FFFFFF] pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={tab.isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-2 pt-2 pb-1 text-[11px] font-semibold transition-colors",
                  tab.isActive
                    ? "text-[#10B981]"
                    : "text-[#64748B] hover:text-[#0F172A]"
                )}
              >
                {/* Top non-color indicator bar for active tab */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0 h-0.5 w-8 rounded-full transition-opacity",
                    tab.isActive ? "bg-[#10B981] opacity-100" : "opacity-0"
                  )}
                />

                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    className="size-5"
                    strokeWidth={tab.isActive ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                  {typeof tab.badge === "number" && tab.badge > 0 && (
                    <motion.span
                      key={tab.badge}
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 18,
                      }}
                      className="absolute -top-1.5 -right-2.5 flex min-w-[18px] items-center justify-center rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] px-1 py-0.5 font-heading text-[10px] leading-none font-bold text-[#FFFFFF]"
                    >
                      {tab.badge > 99 ? "99+" : tab.badge}
                    </motion.span>
                  )}
                </span>

                <span className="truncate">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
