-- AlterTable
ALTER TABLE `Event`
    ADD COLUMN `meetingLink` VARCHAR(512) NULL;

-- CreateTable
CREATE TABLE `EventReminder` (
    `id` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `EventReminder_eventId_email_key`(`eventId`, `email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `EventReminder`
    ADD CONSTRAINT `EventReminder_eventId_fkey`
    FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Populate the recurring Google Meet link for Morning Devotion events
UPDATE `Event`
SET `meetingLink` = 'https://meet.google.com/iyk-rvrh-tvw'
WHERE (`subcategory` = 'Morning Devotion' OR LOWER(`title`) LIKE '%morning devotion%')
  AND (`meetingLink` IS NULL OR `meetingLink` = '');
