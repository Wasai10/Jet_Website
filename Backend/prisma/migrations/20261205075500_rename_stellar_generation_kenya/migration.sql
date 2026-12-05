-- Correct partner name spelling from Stella Generation Kenya to Stellar Generation Kenya
UPDATE `Department`
SET `name` = 'Stellar Generation Kenya', `updatedAt` = NOW(3)
WHERE LOWER(`name`) = LOWER('Stella Generation Kenya');
