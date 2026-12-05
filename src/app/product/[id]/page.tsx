import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProductDetailData } from "@/lib/catalog";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { Skeleton } from "@/components/ui/skeleton";

function ProductDetailSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
      <Skeleton className="h-5 w-48 rounded bg-[#FFFFFF]" />
      <div className="grid gap-6 rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 lg:grid-cols-12">
        <Skeleton className="aspect-square w-full rounded-3xl bg-[#F8FAFC] lg:col-span-5" />
        <div className="flex flex-col gap-4 lg:col-span-7">
          <Skeleton className="h-6 w-32 rounded-full bg-[#F1F5F9]" />
          <Skeleton className="h-9 w-3/4 rounded bg-[#F1F5F9]" />
          <Skeleton className="h-24 w-full rounded-2xl bg-[#F1F5F9]" />
          <Skeleton className="h-16 w-full rounded-2xl bg-[#F1F5F9]" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getProductDetailData(decodeURIComponent(id));

  if (!data) {
    notFound();
  }

  return (
    <ProductDetailView
      product={data.product}
      variants={data.variants}
      relatedProducts={data.relatedProducts}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
