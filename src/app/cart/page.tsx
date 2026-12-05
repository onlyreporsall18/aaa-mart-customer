import type { Metadata } from "next";
import { CartCheckoutView } from "@/components/cart/CartCheckoutView";

export const metadata: Metadata = {
  title: "Cart & Checkout",
  description:
    "Review your grocery cart, apply promo coupons, and place a Cash on Delivery order in Amalapuram.",
};

export default function CartPage() {
  return <CartCheckoutView />;
}
