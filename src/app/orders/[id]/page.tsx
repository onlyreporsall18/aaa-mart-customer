import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderTrackerView } from "@/components/orders/OrderTrackerView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Live Order Tracker",
  description:
    "Track your AAA Mart Amalapuram order in real time with your 4-digit Delivery PIN.",
};

async function OrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderTrackerView orderId={decodeURIComponent(id)} />;
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 md:px-6">
          <Skeleton className="h-10 w-48 rounded bg-[#FFFFFF]" />
          <Skeleton className="h-40 w-full rounded-3xl bg-[#FFFFFF]" />
          <Skeleton className="h-64 w-full rounded-3xl bg-[#FFFFFF]" />
        </div>
      }
    >
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
