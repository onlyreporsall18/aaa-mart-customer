/**
 * Safe AAA Mart Product Image Audit & Replacement Script
 *
 * Default mode is READ-ONLY (--dry-run): inspects all products in Supabase,
 * outputs duplicate/shared image_url groups and cross-category overlaps, and
 * previews any replacements from a mapping JSON file.
 *
 * Usage:
 *   1) Dry-run audit only (safe, read-only):
 *      node scripts/fix-product-images.mjs
 *
 *   2) Preview replacements from a JSON map ({ "<product_id>": "<new_image_url>" }):
 *      node scripts/fix-product-images.mjs --map scripts/image-replacements.json
 *
 *   3) Apply replacements (requires SUPABASE_SERVICE_ROLE_KEY and explicit --apply):
 *      SUPABASE_SERVICE_ROLE_KEY=... node scripts/fix-product-images.mjs --map scripts/image-replacements.json --apply
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
      .map((line) => {
        const idx = line.indexOf("=");
        return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
      })
  );
}

const args = process.argv.slice(2);
const shouldApply = args.includes("--apply");
const mapFlagIndex = args.indexOf("--map");
const mapFilePath =
  mapFlagIndex >= 0 && args[mapFlagIndex + 1] ? args[mapFlagIndex + 1] : null;

const envFile = loadEnvLocal();
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || envFile.NEXT_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  envFile.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  process.exit(1);
}

if (shouldApply && !serviceKey) {
  console.error("Refusing --apply without SUPABASE_SERVICE_ROLE_KEY in environment.");
  process.exit(1);
}

const supabase = createClient(
  supabaseUrl,
  shouldApply ? serviceKey : anonKey
);

async function main() {
  let products = [];
  for (let from = 0; from < 5000; from += 1000) {
    const { data, error } = await supabase
      .from("products")
      .select("id, name, category_id, subcategory_id, image_url")
      .range(from, from + 999);

    if (error) {
      console.error("Error fetching products:", error.message);
      process.exit(1);
    }
    if (!data || data.length === 0) break;
    products = products.concat(data);
    if (data.length < 1000) break;
  }

  const byBaseUrl = new Map();
  for (const product of products) {
    const base = (product.image_url || "").split("?")[0].trim().toLowerCase();
    if (!base) continue;
    if (!byBaseUrl.has(base)) byBaseUrl.set(base, []);
    byBaseUrl.get(base).push(product);
  }

  const duplicates = Array.from(byBaseUrl.entries())
    .filter(([, rows]) => rows.length > 1)
    .sort((a, b) => b[1].length - a[1].length);

  console.log(`Total products inspected: ${products.length}`);
  console.log(`Unique base image URLs:   ${byBaseUrl.size}`);
  console.log(`Shared image URL groups:  ${duplicates.length}`);
  console.log(
    `Products sharing URLs:    ${duplicates.reduce((s, [, r]) => s + r.length, 0)}`
  );

  if (!mapFilePath) {
    console.log("\nTop 10 shared image_url groups:");
    for (const [base, rows] of duplicates.slice(0, 10)) {
      const cats = Array.from(new Set(rows.map((r) => r.category_id))).join(", ");
      console.log(`- (${rows.length} products) ${base} | categories: [${cats}]`);
    }
    console.log(
      "\nDry-run audit finished. Provide --map <file.json> (and --apply with SUPABASE_SERVICE_ROLE_KEY) to update."
    );
    return;
  }

  const resolvedMapPath = path.resolve(process.cwd(), mapFilePath);
  const replacementMap = JSON.parse(fs.readFileSync(resolvedMapPath, "utf8"));
  const entries = Object.entries(replacementMap);

  console.log(`\nLoaded ${entries.length} replacement entries from ${mapFilePath}.`);

  if (!shouldApply) {
    console.log("Preview (first 10 updates — pass --apply to execute):");
    for (const [productId, nextUrl] of entries.slice(0, 10)) {
      console.log(`  UPDATE products SET image_url = '${nextUrl}' WHERE id = '${productId}';`);
    }
    return;
  }

  let updatedCount = 0;
  for (const [productId, nextUrl] of entries) {
    if (typeof nextUrl !== "string" || !nextUrl.startsWith("http")) continue;
    const { error } = await supabase
      .from("products")
      .update({ image_url: nextUrl })
      .eq("id", productId);

    if (error) {
      console.error(`Failed ${productId}:`, error.message);
    } else {
      updatedCount++;
    }
  }

  console.log(`Successfully updated ${updatedCount} product image_url rows.`);
}

main();
