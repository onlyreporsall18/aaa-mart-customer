import { z } from "zod";
import type { CanonicalOrderStatus } from "@/types/database";

export const checkoutSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters)"),
  customer_phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  delivery_address: z
    .string()
    .trim()
    .min(5, "Please enter your door no., street, and area in Amalapuram"),
  landmark: z.string().trim().optional().default(""),
  payment_mode: z.enum(["Cash on Delivery", "UPI on Delivery"]),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export interface OrderTimelineStep {
  key: CanonicalOrderStatus;
  labelEn: string;
  labelTe: string;
  descEn: string;
  descTe: string;
}

export const ORDER_TIMELINE_STEPS: OrderTimelineStep[] = [
  {
    key: "placed",
    labelEn: "Order Placed",
    labelTe: "ఆర్డర్ నమోదైంది",
    descEn: "We received your order at AAA Mart Amalapuram",
    descTe: "మీ ఆర్డర్ అమలాపురం AAA మార్ట్‌కు అందింది",
  },
  {
    key: "confirmed",
    labelEn: "Store Confirmed",
    labelTe: "స్టోర్ నిర్ధారించింది",
    descEn: "Items verified and accepted by the store team",
    descTe: "స్టోర్ బృందం మీ ఆర్డర్‌ను నిర్ధారించింది",
  },
  {
    key: "packing",
    labelEn: "Packing Your Items",
    labelTe: "ప్యాకింగ్ జరుగుతోంది",
    descEn: "Carefully picking & sealing fresh groceries",
    descTe: "తాజా సరుకులను జాగ్రత్తగా ప్యాక్ చేస్తున్నాము",
  },
  {
    key: "out_for_delivery",
    labelEn: "Out for Delivery",
    labelTe: "డెలివరీకి బయలుదేరింది",
    descEn: "AAA Rider is on the way to your doorstep",
    descTe: "AAA రైడర్ మీ ఇంటి వద్దకు వస్తున్నారు",
  },
  {
    key: "delivered",
    labelEn: "Delivered",
    labelTe: "డెలివరీ పూర్తయింది",
    descEn: "Order handed over & verified via 4-digit PIN",
    descTe: "4-అంకెల PIN ద్వారా డెలివరీ నిర్ధారించబడింది",
  },
];

/**
 * Normalizes both `order_status` and `status` values from existing DB rows
 * (e.g. "Placed", "Packed", "packed", "Out for Delivery", "out for delivery")
 * into the 5 canonical Rider App handshake statuses.
 */
export function normalizeOrderStatus(
  status?: string | null,
  orderStatus?: string | null
): CanonicalOrderStatus {
  const raw = (orderStatus || status || "placed")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (raw === "confirmed") return "confirmed";
  if (raw === "packing" || raw === "packed") return "packing";
  if (raw === "out_for_delivery") return "out_for_delivery";
  if (raw === "delivered") return "delivered";
  return "placed";
}

export function getOrderStepIndex(canonical: CanonicalOrderStatus): number {
  const idx = ORDER_TIMELINE_STEPS.findIndex((s) => s.key === canonical);
  return idx >= 0 ? idx : 0;
}

/**
 * Generates an order ID matching existing AAA Mart format: `AAA-YYMMDD-XXXX`.
 */
export function generateOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `AAA-${yy}${mm}${dd}-${rand}`;
}

/**
 * Generates a random 4-digit Delivery Verification PIN (1000–9999).
 */
export function generateDeliveryPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const RECENT_ORDERS_KEY = "aaa-mart-recent-orders";

export function saveRecentOrderId(orderId: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentOrderIds();
    const updated = [orderId, ...existing.filter((id) => id !== orderId)].slice(
      0,
      20
    );
    window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getRecentOrderIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}
