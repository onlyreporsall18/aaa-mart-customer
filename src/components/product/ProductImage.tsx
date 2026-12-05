"use client";

import * as React from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  iconSizeClass?: string;
  fit?: "cover" | "contain";
}

/**
 * Edge-to-edge full-bleed `aspect-[4/3]` product media container (`rounded-[18px] bg-[#F8FAFC]`)
 * with clean Lucide `Package` `onError` fallback.
 */
export function ProductImage({
  src,
  alt,
  className,
  imageClassName,
  priority = false,
  iconSizeClass = "size-9",
  fit = "cover",
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  return (
    <div
      className={cn(
        "relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[18px] bg-[#F8FAFC]",
        fit === "contain" && "p-2",
        className
      )}
    >
      {showFallback ? (
        <div className="flex flex-col items-center justify-center text-[#94A3B8]">
          <Package
            className={iconSizeClass}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : undefined}
          onError={() => setFailedSrc(src)}
          className={cn(
            "h-full w-full transition-transform duration-300 group-hover:scale-105",
            fit === "contain"
              ? "object-contain mix-blend-multiply"
              : "object-cover",
            imageClassName
          )}
        />
      )}
    </div>
  );
}
