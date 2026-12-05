"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  PackageX,
  Receipt,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizeOrderStatus, saveRecentOrderId } from "@/lib/orders";
import { formatCurrency } from "@/lib/utils";
import { useLanguageStore } from "@/store/useLanguageStore";
import type { Order, OrderItemSnapshot, Profile } from "@/types/database";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { LiveStatusTimeline } from "@/components/orders/LiveStatusTimeline";
import { PinCard } from "@/components/orders/PinCard";
import { RiderCard } from "@/components/orders/RiderCard";

export function OrderTrackerView({ orderId }: { orderId: string }) {
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const [order, setOrder] = React.useState<Order | null>(null);
  const [riderProfile, setRiderProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadRiderProfile = React.useCallback(async (runnerId: string) => {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", runnerId)
        .maybeSingle();
      if (data) {
        setRiderProfile(data as Profile);
      }
    } catch {
      // RLS may restrict rider phone visibility; RiderCard falls back cleanly
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function fetchOrder() {
      try {
        const { data } = await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .maybeSingle();

        if (!active) return;

        if (data) {
          const typed = data as Order;
          setOrder(typed);
          saveRecentOrderId(typed.id);
          if (typed.runner_id) {
            loadRiderProfile(typed.runner_id);
          }
        }
      } catch {
        // Handled via not-found fallback
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchOrder();

    // Supabase Realtime subscription for Rider App / Admin Panel live updates
    const channel = supabase
      .channel(`order-live-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          const updated = payload.new as Order;
          setOrder(updated);
          if (updated.runner_id) {
            loadRiderProfile(updated.runner_id);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [orderId, loadRiderProfile]);

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 md:px-6">
        <Skeleton className="h-10 w-48 rounded bg-[#FFFFFF]" />
        <Skeleton className="h-36 w-full rounded-3xl bg-[#FFFFFF]" />
        <Skeleton className="h-64 w-full rounded-3xl bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B]">
          <PackageX className="size-8" strokeWidth={1.75} />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-extrabold text-[#0F172A]">
            Order not found
          </h1>
          <p className="text-xs text-[#64748B]">
            We couldn&apos;t locate order #{orderId}. Sign in if this order belongs to your account.
          </p>
        </div>
        <Link
          href="/orders"
          className="inline-flex h-10 items-center rounded-full bg-[#0F172A] px-5 font-heading text-xs font-bold text-[#FFFFFF]"
        >
          Back to My Orders
        </Link>
      </div>
    );
  }

  const canonicalStatus = normalizeOrderStatus(order.status, order.order_status);
  const items = (order.items as OrderItemSnapshot[] | null) ?? [];
  const itemTotal = order.item_total ?? order.subtotal ?? 0;
  const deliveryFee = order.delivery_fee ?? 0;
  const handlingFee = order.handling_fee ?? 0;
  const discount = order.discount ?? 0;
  const toPay = order.to_pay ?? order.total_amount ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            aria-label="Back to orders"
            className="flex size-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="flex flex-col">
            <h1 className="font-heading text-lg font-extrabold text-[#0F172A] sm:text-xl">
              {activeLang === "te" ? "ఆర్డర్" : "Order"} #{order.id}
            </h1>
            <span className="text-xs text-[#64748B]">
              {activeLang === "te" ? "నమోదు సమయం" : "Placed"}{" "}
              {new Date(order.created_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </div>
        </div>

        <Link
          href="/categories"
          className="rounded-full border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2 font-heading text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          {activeLang === "te" ? "మరిన్ని కొనండి" : "Shop More"}
        </Link>
      </div>

      {/* 4-Digit Delivery Verification PIN (Shown while order is active) */}
      {canonicalStatus !== "delivered" && order.delivery_pin && (
        <PinCard pin={order.delivery_pin} />
      )}

      {/* Live 5-Step Status Timeline */}
      <LiveStatusTimeline
        status={order.status}
        orderStatus={order.order_status}
      />

      {/* Assigned Rider Card (Visible when runner_id is assigned) */}
      {order.runner_id && (
        <RiderCard runnerId={order.runner_id} riderProfile={riderProfile} />
      )}

      {/* Delivery Address Card */}
      <section className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <MapPin className="size-4 text-[#10B981]" strokeWidth={2} />
          <h2 className="font-heading text-sm font-extrabold">
            {activeLang === "te" ? "డెలివరీ చిరునామా" : "Delivery Address"}
          </h2>
        </div>
        <div className="text-xs leading-relaxed text-[#64748B]">
          {order.customer_name && (
            <p className="font-semibold text-[#0F172A]">
              {order.customer_name}
              {order.customer_phone ? ` · ${order.customer_phone}` : ""}
            </p>
          )}
          <p>{order.delivery_address}</p>
          {order.landmark && <p>Landmark: {order.landmark}</p>}
        </div>
      </section>

      {/* Itemized Receipt */}
      <section className="flex flex-col gap-3.5 rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="size-4 text-[#10B981]" strokeWidth={2} />
            <h2 className="font-heading text-sm font-extrabold text-[#0F172A]">
              {activeLang === "te" ? "ఆర్డర్ రసీదు" : "Itemized Receipt"}
            </h2>
          </div>
          <span className="rounded-full bg-[#F8FAFC] px-3 py-1 text-[11px] font-semibold text-[#64748B]">
            {order.payment_mode || order.payment_method || "Cash on Delivery"}
          </span>
        </div>

        {items.length > 0 && (
          <ul className="divide-y divide-[#E2E8F0]">
            {items.map((item, idx) => (
              <li
                key={`${item.product_id}-${idx}`}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold text-[#0F172A]">
                    {item.product_name}
                  </span>
                  <span className="text-[#64748B]">
                    {item.pack_label} × {item.quantity} ·{" "}
                    {formatCurrency(item.unit_price)} each
                  </span>
                </div>
                <span className="shrink-0 font-heading font-bold text-[#0F172A]">
                  {formatCurrency(item.line_total)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <Separator />

        <div className="flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Item Total</span>
            <span className="font-semibold text-[#0F172A]">
              {formatCurrency(itemTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Delivery Fee</span>
            {deliveryFee === 0 ? (
              <span className="font-bold text-[#10B981]">FREE</span>
            ) : (
              <span className="font-semibold text-[#0F172A]">
                {formatCurrency(deliveryFee)}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-[#64748B]">
            <span>Handling Fee</span>
            <span className="font-semibold text-[#0F172A]">
              {formatCurrency(handlingFee)}
            </span>
          </div>
          {discount > 0 && (
            <div className="flex items-center justify-between text-[#10B981]">
              <span>
                Discount
                {order.coupon_code ? ` (${order.coupon_code})` : ""}
              </span>
              <span className="font-bold">-{formatCurrency(discount)}</span>
            </div>
          )}

          <Separator className="my-1" />

          <div className="flex items-center justify-between text-base font-extrabold text-[#0F172A]">
            <span className="font-heading">Total Paid / To Pay</span>
            <span className="font-heading">{formatCurrency(toPay)}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
