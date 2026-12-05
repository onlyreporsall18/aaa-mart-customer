import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type {
  Banner,
  Category,
  Product,
  ProductVariant,
  Subcategory,
} from "@/types/database";

const FRESH_GROCERY_CATEGORIES = [
  "fresh-vegetables",
  "fresh-fruits",
  "dairy-bread-eggs",
] as const;

const EXCLUDED_HOME_CATEGORIES = new Set([
  "genie",
  "electronics-accessories",
]);

const EXCLUDED_HOME_KEYWORDS =
  /\b(genie|parcel|courier|runner|pick\s*&?\s*drop|errand|service|cable|charger|adapter|earphone|headphone)\b/i;

function isCleanGroceryProduct(product: Product): boolean {
  if (product.category_id && EXCLUDED_HOME_CATEGORIES.has(product.category_id)) {
    return false;
  }
  const haystack = [
    product.name,
    product.category_name,
    product.subcategory,
    product.category_id,
  ]
    .filter(Boolean)
    .join(" ");

  return !EXCLUDED_HOME_KEYWORDS.test(haystack);
}

function normalizeImageKey(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  // Strip query parameters so identical stock photos with different crop params still deduplicate
  const qIdx = trimmed.indexOf("?");
  return (qIdx >= 0 ? trimmed.slice(0, qIdx) : trimmed).toLowerCase();
}

function selectUniqueHomeProducts(
  candidates: Product[],
  targetCount: number,
  usedImages: Set<string>,
  usedIds: Set<string>
): Product[] {
  const picked: Product[] = [];

  for (const product of candidates) {
    if (picked.length >= targetCount) break;
    if (usedIds.has(product.id)) continue;
    if (!isCleanGroceryProduct(product)) continue;

    const imgKey = normalizeImageKey(product.image_url);
    if (imgKey && usedImages.has(imgKey)) continue;

    if (imgKey) usedImages.add(imgKey);
    usedIds.add(product.id);
    picked.push(product);
  }

  return picked;
}

export async function getActiveBanners(): Promise<Banner[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("banners")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return (data as Banner[]) ?? [];
}

export async function getActiveCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return (data as Category[]) ?? [];
}

export async function getAllSubcategories(): Promise<Subcategory[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("subcategories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return (data as Subcategory[]) ?? [];
}

export async function getHomeCatalogData() {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();

  const [bannersRes, categoriesRes, freshRes, bestRes] = await Promise.all([
    supabase
      .from("banners")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .eq("in_stock", true)
      .in("category_id", [...FRESH_GROCERY_CATEGORIES])
      .order("discount_percentage", { ascending: false })
      .order("name", { ascending: true })
      .limit(48),
    supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .eq("in_stock", true)
      .eq("is_bestseller", true)
      .not("category_id", "in", "(genie,electronics-accessories)")
      .order("discount_percentage", { ascending: false })
      .order("name", { ascending: true })
      .limit(64),
  ]);

  const usedImages = new Set<string>();
  const usedIds = new Set<string>();

  const freshPicks = selectUniqueHomeProducts(
    (freshRes.data as Product[]) ?? [],
    8,
    usedImages,
    usedIds
  );

  const bestSellers = selectUniqueHomeProducts(
    (bestRes.data as Product[]) ?? [],
    8,
    usedImages,
    usedIds
  );

  return {
    banners: (bannersRes.data as Banner[]) ?? [],
    categories: (categoriesRes.data as Category[]) ?? [],
    freshPicks,
    bestSellers,
  };
}

export async function getProductDetailData(productId: string) {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .maybeSingle();

  if (!product) {
    return null;
  }

  const typedProduct = product as Product;

  const [variantsRes, relatedRes] = await Promise.all([
    supabase
      .from("product_variants")
      .select("*")
      .eq("product_id", productId)
      .order("selling_price", { ascending: true }),
    typedProduct.category_id
      ? supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .eq("in_stock", true)
          .eq("category_id", typedProduct.category_id)
          .neq("id", productId)
          .limit(4)
      : Promise.resolve({ data: [] }),
  ]);

  return {
    product: typedProduct,
    variants: (variantsRes.data as ProductVariant[]) ?? [],
    relatedProducts: (relatedRes.data as Product[]) ?? [],
  };
}
