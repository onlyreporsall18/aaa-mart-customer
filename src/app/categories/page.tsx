import { Suspense } from "react";
import type { Metadata } from "next";
import { getActiveCategories, getAllSubcategories } from "@/lib/catalog";
import { CategoriesExplorer } from "@/components/categories/CategoriesExplorer";
import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Browse Categories & Groceries",
  description:
    "Explore 1,200+ groceries across 26 categories and 76 sub-categories in Amalapuram.",
};

function CategoriesLoadingFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6 md:px-6">
      <Skeleton className="hidden h-[540px] w-60 shrink-0 rounded-2xl bg-[#FFFFFF] md:block" />
      <div className="flex flex-1 flex-col gap-4">
        <Skeleton className="h-16 w-full rounded-2xl bg-[#FFFFFF]" />
        <ProductGridSkeleton
          count={8}
          className="grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        />
      </div>
    </div>
  );
}

async function CategoriesContent() {
  const [categories, subcategories] = await Promise.all([
    getActiveCategories(),
    getAllSubcategories(),
  ]);

  return (
    <CategoriesExplorer
      categories={categories}
      subcategories={subcategories}
    />
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<CategoriesLoadingFallback />}>
      <CategoriesContent />
    </Suspense>
  );
}
