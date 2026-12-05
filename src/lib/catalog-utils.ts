import type { Product, ProductVariant } from "@/types/database";

export interface ResolvedPackOption {
  variantId: string | null;
  label: string;
  price: number;
  mrp: number;
  inStock: boolean;
  imageUrl: string | null;
}

/**
 * Merges `product_variants` rows and `product.packs` JSONB into a clean,
 * deduplicated list of selectable pack options for ProductCard, VariantSheet, and Product Detail.
 */
export function resolveProductOptions(
  product: Product,
  variants?: ProductVariant[] | null
): ResolvedPackOption[] {
  const optionMap = new Map<string, ResolvedPackOption>();

  const normalizeKey = (label: string) =>
    label.trim().toLowerCase().replace(/\s+/g, "");

  if (Array.isArray(product.packs)) {
    for (const pack of product.packs) {
      if (!pack?.label) continue;
      const key = normalizeKey(pack.label);
      const price = Number(pack.price) || Number(product.price) || 0;
      const mrp = Number(pack.mrp) || price;
      optionMap.set(key, {
        variantId: null,
        label: pack.label.trim(),
        price,
        mrp: Math.max(mrp, price),
        inStock: product.in_stock !== false,
        imageUrl: product.image_url,
      });
    }
  }

  if (Array.isArray(variants)) {
    for (const variant of variants) {
      if (!variant.unit_label || variant.is_available === false) continue;
      const key = normalizeKey(variant.unit_label);
      const price = Number(variant.selling_price) || Number(product.price) || 0;
      const mrp = Number(variant.mrp) || price;
      const existing = optionMap.get(key);

      optionMap.set(key, {
        variantId: variant.id,
        label: existing?.label ?? variant.unit_label.trim(),
        price,
        mrp: Math.max(mrp, price),
        inStock: variant.stock_qty === null || variant.stock_qty > 0,
        imageUrl: variant.image_url ?? existing?.imageUrl ?? product.image_url,
      });
    }
  }

  if (optionMap.size === 0) {
    const fallbackLabel = product.pack_size || product.unit || "Standard";
    const price = Number(product.price) || 0;
    const mrp = Number(product.mrp) || price;
    return [
      {
        variantId: null,
        label: fallbackLabel,
        price,
        mrp: Math.max(mrp, price),
        inStock: product.in_stock !== false,
        imageUrl: product.image_url,
      },
    ];
  }

  const options = Array.from(optionMap.values());

  const defaultVariant = variants?.find((v) => v.is_default);
  const preferredLabel =
    defaultVariant?.unit_label ?? product.pack_size ?? product.unit;
  if (preferredLabel) {
    const preferredKey = normalizeKey(preferredLabel);
    const idx = options.findIndex(
      (opt) => normalizeKey(opt.label) === preferredKey
    );
    if (idx > 0) {
      const [match] = options.splice(idx, 1);
      options.unshift(match);
    }
  }

  return options;
}

/**
 * Computes integer discount percentage if MRP exceeds selling price.
 */
export function getDiscountPercent(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}
