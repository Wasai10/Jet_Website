-- Remove legacy uncategorised events (leaving all categorised events intact)
DELETE FROM `Event`
WHERE `mainCategory` IS NULL;
