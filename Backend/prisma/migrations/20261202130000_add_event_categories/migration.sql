-- AlterTable
ALTER TABLE `Event`
    ADD COLUMN `mainCategory` VARCHAR(191) NULL,
    ADD COLUMN `subcategory` VARCHAR(191) NULL;

-- Map ONLY the two explicitly approved existing categories:
-- 1. Vision Summit -> PARTNERSHIPS > Vision Summit
UPDATE `Event`
SET `mainCategory` = 'PARTNERSHIPS',
    `subcategory` = 'Vision Summit',
    `ownership` = 'PARTNERSHIP'
WHERE LOWER(TRIM(`title`)) = 'vision summit';

-- 2. Abacy Feed a Widow Initiative -> PARTNERSHIPS > Abacy Feed a Widow Initiative
UPDATE `Event`
SET `mainCategory` = 'PARTNERSHIPS',
    `subcategory` = 'Abacy Feed a Widow Initiative',
    `ownership` = 'PARTNERSHIP'
WHERE LOWER(TRIM(`title`)) = 'abacy feed a widow initiative';
