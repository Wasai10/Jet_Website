-- Replace PC-filename titles on existing gallery photos with their clean subcategory/category name
-- Non-destructive: preserves all photos, URLs, publicIds, categories, subcategories, alt text, and featured flags
UPDATE `Photo`
SET `title` = COALESCE(NULLIF(TRIM(`subcategory`), ''), NULLIF(TRIM(`category`), ''), 'JET Ministries Gallery');
