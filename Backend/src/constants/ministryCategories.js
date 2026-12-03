const MINISTRY_CATEGORIES = [
  {
    id: "JET_EVENTS",
    label: "JET EVENTS",
    allLabel: "All JET Events",
    subcategories: [
      "Missions",
      "Morning Devotion",
      "Virtual Fellowship",
      "House Fellowships",
      "Impact Conference",
    ],
  },
  {
    id: "PARTNERSHIPS",
    label: "PARTNERSHIPS",
    allLabel: "All Partnerships",
    subcategories: [
      "Vision Summit",
      "SGK – Stellar Generation Kenya",
      "Abacy Feed a Widow Initiative",
      "Kwetu Home of Peace",
    ],
  },
];

const RECURRING_SUBCATEGORY_SCHEDULES = {
  "Morning Devotion": {
    label: "Every Monday",
    shortBadge: "MON",
    subBadge: "EVERY MONDAY",
    defaultMeetingLink: "https://meet.google.com/iyk-rvrh-tvw",
    usesReminderInsteadOfRsvp: true,
    rrule: "FREQ=WEEKLY;BYDAY=MO",
  },
  "Virtual Fellowship": {
    label: "Resumes next year (2027)",
    shortBadge: "2027",
    subBadge: "RESUMES 2027",
    defaultMeetingLink: null,
    usesReminderInsteadOfRsvp: false,
    isPausedUntilNextYear: true,
    rrule: "FREQ=MONTHLY",
  },
};

const VALID_MAIN_CATEGORIES = MINISTRY_CATEGORIES.map((c) => c.label);

const GALLERY_EXCLUDED_SUBCATEGORIES = new Set([
  "Morning Devotion",
  "Virtual Fellowship",
]);

const GALLERY_CATEGORIES = MINISTRY_CATEGORIES.map((cat) => ({
  ...cat,
  subcategories: cat.subcategories.filter(
    (sub) => !GALLERY_EXCLUDED_SUBCATEGORIES.has(sub)
  ),
}));

const getSubcategoriesForMain = (mainCategory) => {
  const found = MINISTRY_CATEGORIES.find((c) => c.label === mainCategory);
  return found ? found.subcategories : [];
};

const getGallerySubcategoriesForMain = (mainCategory) => {
  const found = GALLERY_CATEGORIES.find((c) => c.label === mainCategory);
  return found ? found.subcategories : [];
};

const isValidCategoryPair = (mainCategory, subcategory) => {
  if (!mainCategory && !subcategory) return true;
  if (!mainCategory && subcategory) return false;
  if (!VALID_MAIN_CATEGORIES.includes(mainCategory)) return false;
  if (!subcategory) return true;
  return getSubcategoriesForMain(mainCategory).includes(subcategory);
};

const isValidGalleryCategoryPair = (mainCategory, subcategory) => {
  if (!mainCategory && !subcategory) return true;
  if (!mainCategory && subcategory) return false;
  if (!VALID_MAIN_CATEGORIES.includes(mainCategory)) return false;
  if (!subcategory) return true;
  return getGallerySubcategoriesForMain(mainCategory).includes(subcategory);
};

const getRecurringSchedule = (eventOrSubcategory) => {
  const sub =
    typeof eventOrSubcategory === "string"
      ? eventOrSubcategory
      : eventOrSubcategory?.subcategory;
  if (!sub) return null;
  return RECURRING_SUBCATEGORY_SCHEDULES[sub] || null;
};

const isEventUpcoming = (event) => {
  if (getRecurringSchedule(event)) return true;
  const raw = event?.endDate || event?.date;
  if (!raw) return false;
  const end = new Date(raw);
  if (Number.isNaN(end.getTime())) return false;
  end.setHours(23, 59, 59, 999);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return end >= todayStart;
};

module.exports = {
  MINISTRY_CATEGORIES,
  GALLERY_CATEGORIES,
  RECURRING_SUBCATEGORY_SCHEDULES,
  VALID_MAIN_CATEGORIES,
  getSubcategoriesForMain,
  getGallerySubcategoriesForMain,
  isValidCategoryPair,
  isValidGalleryCategoryPair,
  getRecurringSchedule,
  isEventUpcoming,
};
