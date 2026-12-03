-- Move Kwetu Home of Peace photos from JET EVENTS to PARTNERSHIPS > Kwetu Home of Peace
UPDATE `Photo`
SET `category` = 'PARTNERSHIPS',
    `subcategory` = 'Kwetu Home of Peace',
    `title` = 'Kwetu Home of Peace'
WHERE LOWER(`alt`) LIKE '%kwetu home of peace%'
   OR LOWER(`title`) LIKE '%kwetu home of peace%';
