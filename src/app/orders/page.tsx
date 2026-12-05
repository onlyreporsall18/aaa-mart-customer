import type { Metadata } from "next";
import { OrdersListView } from "@/components/orders/OrdersListView";

export const metadata: Metadata = {
  title: "My Orders",
  description:
    "View your AAA Mart orders, check 4-digit delivery PINs, and track deliveries live.",
};

export default function OrdersPage() {
  return <OrdersListView />;
}
