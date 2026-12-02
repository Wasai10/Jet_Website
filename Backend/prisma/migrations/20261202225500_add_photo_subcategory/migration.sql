-- Add Photo.subcategory column safely if it does not already exist
SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'Photo'
    AND COLUMN_NAME = 'subcategory'
);

SET @ddl := IF(
  @col_exists = 0,
  'ALTER TABLE `Photo` ADD COLUMN `subcategory` VARCHAR(191) NULL AFTER `category`',
  'SELECT 1'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
