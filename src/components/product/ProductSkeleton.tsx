import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ProductSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-3 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-3.5 shadow-[0_4px_20px_rgba(15,23,42,0.05)]",
        className
      )}
    >
      <div className="flex flex-col gap-2.5">
        <Skeleton className="aspect-[4/3] w-full rounded-[18px] bg-[#F7F9F8]" />
        <Skeleton className="h-3.5 w-14 rounded bg-slate-100" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-full rounded bg-slate-100" />
          <Skeleton className="h-4 w-2/3 rounded bg-slate-100" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <Skeleton className="h-5 w-16 rounded bg-slate-100" />
        <Skeleton className="h-8 w-16 rounded-full bg-slate-100" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 sm:gap-x-6",
        className
      )}
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProductSkeleton key={index} />
      ))}
    </div>
  );
}
