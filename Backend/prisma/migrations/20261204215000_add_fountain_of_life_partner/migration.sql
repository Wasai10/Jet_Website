-- Seed Fountain of Life Worship Church as a partner idempotently
INSERT INTO `Department` (`id`, `name`, `description`, `backgroundImage`, `bgImagePublicId`, `leaderId`, `order`, `createdAt`, `updatedAt`)
SELECT
  UUID(),
  'Fountain of Life Worship Church',
  'Partnering with JET Ministries International in worship, discipleship, and advancing the Gospel to transform lives and nations.',
  '/partners/flwc-logo.jpg',
  NULL,
  NULL,
  3,
  NOW(3),
  NOW(3)
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM `Department` WHERE LOWER(`name`) = LOWER('Fountain of Life Worship Church')
);
