-- DropForeignKey
ALTER TABLE `Department` DROP FOREIGN KEY `Department_leaderId_fkey`;

-- AlterTable
ALTER TABLE `Department` MODIFY `leaderId` VARCHAR(191) NULL;

-- AddForeignKey
ALTER TABLE `Department` ADD CONSTRAINT `Department_leaderId_fkey` FOREIGN KEY (`leaderId`) REFERENCES `Leadership`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed initial partner organizations idempotently
INSERT INTO `Department` (`id`, `name`, `description`, `backgroundImage`, `bgImagePublicId`, `leaderId`, `order`, `createdAt`, `updatedAt`)
SELECT
  UUID(),
  'Stella Generation Kenya',
  'Partnering with JET Ministries International to empower and transform the next generation through mentorship, outreach, and community impact.',
  '/partners/sgk-logo.png',
  NULL,
  NULL,
  1,
  NOW(3),
  NOW(3)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM `Department` WHERE LOWER(`name`) = LOWER('Stella Generation Kenya')
);

INSERT INTO `Department` (`id`, `name`, `description`, `backgroundImage`, `bgImagePublicId`, `leaderId`, `order`, `createdAt`, `updatedAt`)
SELECT
  UUID(),
  'Maranatha Christian Chapels International',
  'Partnering with JET Ministries International to advance the Gospel, strengthen believers, and build Kingdom impact across nations.',
  '/partners/mcci-logo.jpg',
  NULL,
  NULL,
  2,
  NOW(3),
  NOW(3)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM `Department` WHERE LOWER(`name`) = LOWER('Maranatha Christian Chapels International')
);
