import { Suspense } from "react";
import { getHomeCatalogData } from "@/lib/catalog";
import { HeroBanner } from "@/components/home/HeroBanner";
import { CategoryStrip } from "@/components/home/CategoryStrip";
import { PromoCards } from "@/components/home/PromoCards";
import { HomeProductSection } from "@/components/home/HomeProductSection";
import { BuyAgainSection } from "@/components/home/BuyAgainSection";
import { ProductGridSkeleton } from "@/components/product/ProductSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

function HomeLoadingFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-14 px-5 py-6 sm:px-8 sm:py-8">
      <Skeleton className="h-[340px] w-full rounded-[28px] bg-[#F8FAFC]" />
      <div className="flex gap-5 overflow-hidden">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="flex shrink-0 flex-col items-center gap-2.5">
            <Skeleton className="size-20 rounded-full bg-[#F8FAFC] md:size-24" />
            <Skeleton className="h-3 w-16 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <ProductGridSkeleton count={8} />
    </div>
  );
}

async function HomeContent() {
  const { banners, categories, freshPicks, bestSellers } =
    await getHomeCatalogData();

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-14 px-5 py-6 sm:px-8 sm:py-8">
      <HeroBanner banners={banners} />

      <CategoryStrip categories={categories} />

      <HomeProductSection
        id="todays-fresh-picks"
        titleEn="Today's Fresh Picks"
        titleTe="నేటి తాజా ఎంపికలు"
        subtitleEn="Farm-fresh vegetables, fruits & morning dairy in Amalapuram"
        subtitleTe="అమలాపురంలో తాజా కూరగాయలు, పండ్లు & పాలు"
        href="/categories?category=fresh-vegetables"
        products={freshPicks}
      />

      <PromoCards />

      <HomeProductSection
        id="best-selling-products"
        titleEn="Best Selling Products"
        titleTe="అత్యధికంగా అమ్ముడవుతున్నవి"
        subtitleEn="Top pantry staples & everyday essentials ordered across town"
        subtitleTe="అమలాపురంలో ప్రతిరోజూ వినియోగదారులు ఎంచుకునే సరుకులు"
        href="/categories?sort=popular"
        products={bestSellers}
      />

      <BuyAgainSection />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeLoadingFallback />}>
      <HomeContent />
    </Suspense>
  );
}
