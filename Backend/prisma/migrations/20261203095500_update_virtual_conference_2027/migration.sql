-- Update Virtual Fellowship / Jet Virtual Conference to static 2027 status
UPDATE `Event`
SET `location` = 'To be communicated',
    `time` = 'To be communicated',
    `meetingLink` = NULL
WHERE `subcategory` = 'Virtual Fellowship'
   OR LOWER(`title`) LIKE '%virtual conference%';

-- Clean up Morning Devotion tag if it contains a raw URL
UPDATE `Event`
SET `tag` = 'Morning Devotion'
WHERE (`subcategory` = 'Morning Devotion' OR LOWER(`title`) LIKE '%morning devotion%')
  AND `tag` LIKE 'http%';
