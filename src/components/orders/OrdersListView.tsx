"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  getRecentOrderIds,
  normalizeOrderStatus,
  ORDER_TIMELINE_STEPS,
} from "@/lib/orders";
import { cn, formatCurrency } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import { useLanguageStore } from "@/store/useLanguageStore";
import type { Order, OrderItemSnapshot, Product } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export function OrdersListView() {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [reorderingId, setReorderingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function loadOrders() {
      try {
        const recentIds = getRecentOrderIds();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        const queries: Promise<Order[]>[] = [];

        if (user) {
          queries.push(
            Promise.resolve(
              supabase
                .from("orders")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false })
                .limit(20)
            ).then(({ data }) => (data as Order[]) ?? [])
          );
        }

        if (recentIds.length > 0) {
          queries.push(
            Promise.resolve(
              supabase
                .from("orders")
                .select("*")
                .in("id", recentIds)
                .order("created_at", { ascending: false })
            ).then(({ data }) => (data as Order[]) ?? [])
          );
        }

        if (queries.length === 0) {
          if (active) setLoading(false);
          return;
        }

        const results = await Promise.all(queries);
        if (!active) return;

        const mergedMap = new Map<string, Order>();
        for (const list of results) {
          for (const order of list) {
            mergedMap.set(order.id, order);
          }
        }

        const merged = Array.from(mergedMap.values()).sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

        setOrders(merged);
      } catch {
        // Ignore transient failure
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, []);

  async function handleReorder(order: Order) {
    const snapshots = (order.items as OrderItemSnapshot[] | null) ?? [];
    if (snapshots.length === 0) return;

    setReorderingId(order.id);
    try {
      const supabase = createClient();
      const ids = snapshots.map((i) => i.product_id).filter(Boolean);
      const { data: liveProducts } = await supabase
        .from("products")
        .select("*")
        .in("id", ids);

      const productMap = new Map<string, Product>();
      for (const p of (liveProducts as Product[]) ?? []) {
        productMap.set(p.id, p);
      }

      for (const item of snapshots) {
        const live = productMap.get(item.product_id);
        addItem({
          productId: item.product_id,
          name: live?.name ?? item.product_name,
          name_te: live?.name_te ?? null,
          image_url: live?.image_url ?? null,
          packLabel: item.pack_label || live?.pack_size || live?.unit || "Standard",
          price: item.unit_price,
          mrp: live?.mrp ?? item.unit_price,
          quantity: item.quantity,
        });
      }

      toast.success("Items added back to your cart!");
      router.push("/cart");
    } catch {
      toast.error("Could not reorder items right now.");
    } finally {
      setReorderingId(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-6 md:px-6">
        <Skeleton className="h-8 w-44 rounded bg-[#FFFFFF]" />
        <Skeleton className="h-36 w-full rounded-3xl bg-[#FFFFFF]" />
        <Skeleton className="h-36 w-full rounded-3xl bg-[#FFFFFF]" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#10B981]">
          <PackageCheck className="size-8" strokeWidth={1.75} />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-extrabold text-[#0F172A]">
            {activeLang === "te" ? "ఇంకా ఆర్డర్లు లేవు" : "No orders yet"}
          </h1>
          <p className="text-xs text-[#64748B]">
            Your active and past Amalapuram grocery orders will appear here.
          </p>
        </div>
        <Link
          href="/categories"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F172A] px-6 font-heading text-sm font-bold text-[#FFFFFF]"
        >
          <span>Start Shopping</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
          {activeLang === "te" ? "నా ఆర్డర్లు" : "My Orders"}
        </h1>
        <p className="text-xs text-[#64748B]">
          Track live delivery status, 4-digit verification PINs, or reorder past groceries.
        </p>
      </div>

      <div className="flex flex-col gap-3.5">
        {orders.map((order) => {
          const canonical = normalizeOrderStatus(
            order.status,
            order.order_status
          );
          const stepMeta =
            ORDER_TIMELINE_STEPS.find((s) => s.key === canonical) ??
            ORDER_TIMELINE_STEPS[0];
          const items = (order.items as OrderItemSnapshot[] | null) ?? [];
          const totalPay = order.to_pay ?? order.total_amount ?? 0;
          const isDelivered = canonical === "delivered";

          return (
            <article
              key={order.id}
              className="flex flex-col gap-4 rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-extrabold text-[#0F172A]">
                      #{order.id}
                    </span>
                    <Badge
                      className={cn(
                        "px-2.5 py-0.5 text-[11px] font-bold",
                        isDelivered
                          ? "bg-[#F1F5F9] text-[#0F172A]"
                          : "bg-[#ECFDF5] text-[#065F46]"
                      )}
                    >
                      {activeLang === "te"
                        ? stepMeta.labelTe
                        : stepMeta.labelEn}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span>
                      {new Date(order.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <span className="font-heading text-base font-extrabold text-[#0F172A]">
                    {formatCurrency(totalPay)}
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    {items.length} {items.length === 1 ? "item" : "items"}
                  </span>
                </div>
              </div>

              {items.length > 0 && (
                <p className="line-clamp-1 text-xs text-[#64748B]">
                  {items
                    .map((i) => `${i.product_name} × ${i.quantity}`)
                    .join(", ")}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                <div className="text-xs font-medium text-[#64748B]">
                  {!isDelivered && order.delivery_pin ? (
                    <span>
                      Delivery PIN:{" "}
                      <strong className="font-heading text-[#0F172A]">
                        {order.delivery_pin}
                      </strong>
                    </span>
                  ) : (
                    <span>{order.payment_mode || "Cash on Delivery"}</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {items.length > 0 && (
                    <button
                      type="button"
                      disabled={reorderingId === order.id}
                      onClick={() => handleReorder(order)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 font-heading text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#F1F5F9] disabled:opacity-60"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>
                        {reorderingId === order.id ? "Adding..." : "Reorder"}
                      </span>
                    </button>
                  )}

                  <Link
                    href={`/orders/${encodeURIComponent(order.id)}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
                  >
                    <span>{isDelivered ? "View Receipt" : "Track Live"}</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
