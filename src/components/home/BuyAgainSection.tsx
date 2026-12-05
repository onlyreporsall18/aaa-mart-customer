"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLanguageStore } from "@/store/useLanguageStore";
import type { OrderItemSnapshot, Product } from "@/types/database";
import { ProductCard } from "@/components/product/ProductCard";
import {
  FadeUp,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/MotionPrimitives";

/**
 * Displays previously ordered items for 1-tap re-ordering when signed in.
 * Gracefully hides itself for guests or users with no order history.
 */
export function BuyAgainSection() {
  const [products, setProducts] = React.useState<Product[]>([]);

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  React.useEffect(() => {
    let active = true;

    async function loadBuyAgain() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user || !active) return;

        const { data: orders } = await supabase
          .from("orders")
          .select("items")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5);

        if (!orders || orders.length === 0 || !active) return;

        const productIds: string[] = [];
        for (const order of orders) {
          const items = order.items as OrderItemSnapshot[] | null;
          if (!Array.isArray(items)) continue;
          for (const item of items) {
            if (item.product_id && !productIds.includes(item.product_id)) {
              productIds.push(item.product_id);
            }
          }
        }

        if (productIds.length === 0 || !active) return;

        const { data: matchedProducts } = await supabase
          .from("products")
          .select("*")
          .in("id", productIds.slice(0, 8))
          .eq("is_active", true);

        if (active && matchedProducts) {
          setProducts((matchedProducts as Product[]).slice(0, 8));
        }
      } catch {
        // Gracefully suppress on unauthenticated / transient failure
      }
    }

    loadBuyAgain();

    return () => {
      active = false;
    };
  }, []);

  if (products.length === 0) return null;

  return (
    <section aria-labelledby="buy-again-heading" className="flex flex-col gap-6">
      <FadeUp inView y={16}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <RotateCcw
              className="size-4 text-[#10B981]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h2
              id="buy-again-heading"
              className="font-heading text-xl font-bold tracking-[-0.03em] text-[#0F172A] sm:text-2xl"
            >
              {activeLang === "te" ? "మళ్ళీ కొనండి" : "Buy Again"}
            </h2>
          </div>

          <Link
            href="/orders"
            className="text-xs font-semibold text-[#10B981] hover:underline sm:text-sm"
          >
            {activeLang === "te" ? "నా ఆర్డర్లు" : "Past Orders"}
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
