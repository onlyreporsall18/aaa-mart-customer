-- Safe, Non-Destructive Template for Fixing Mismatched / Shared Product Images in Supabase
-- Review and replace placeholder URLs with your verified Supabase Storage or CDN product image URLs
-- before executing in the Supabase SQL Editor.

-- 1. Inspect top duplicate image URLs and cross-category overlaps (READ-ONLY)
SELECT
  split_part(image_url, '?', 1) AS base_image_url,
  count(*) AS product_count,
  array_agg(DISTINCT category_id) AS categories,
  (array_agg(name ORDER BY name))[1:5] AS sample_products
FROM public.products
GROUP BY split_part(image_url, '?', 1)
HAVING count(*) > 1
ORDER BY product_count DESC;

-- 2. Inspect specific mismatched items found during the audit (READ-ONLY)
SELECT id, name, category_id, subcategory_id, image_url
FROM public.products
WHERE
  (category_id = 'atta-rice-dal' AND image_url LIKE '%photo-1518977676601%') -- Tata Salt using Potato photo
  OR (category_id = 'paan-corner' AND image_url LIKE '%photo-1583863788434%') -- Electronic lighter sharing Electronics cable photo
  OR (category_id = 'paan-corner' AND image_url LIKE '%photo-1576045057995%') -- Paan/Gulkand sharing Spinach photo
  OR (category_id = 'genie' AND image_url LIKE '%photo-1584308666744%');      -- Genie sharing Pharma pill photo

-- 3. Example single-row / batch update template (DO NOT RUN WITH PLACEHOLDER URLs)
/*
BEGIN;

UPDATE public.products
SET image_url = 'https://<your-project>.supabase.co/storage/v1/object/public/products/tata-salt.jpg'
WHERE id = 'p_att_tata_salt_vacuum_evaporated_iodized_salt';

-- Add additional verified id -> image_url mappings here:
-- UPDATE public.products SET image_url = '...' WHERE id = '...';

COMMIT;
*/
