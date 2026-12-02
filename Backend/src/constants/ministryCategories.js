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
    ],
  },
];

const VALID_MAIN_CATEGORIES = MINISTRY_CATEGORIES.map((c) => c.label);

const getSubcategoriesForMain = (mainCategory) => {
  const found = MINISTRY_CATEGORIES.find((c) => c.label === mainCategory);
  return found ? found.subcategories : [];
};

const isValidCategoryPair = (mainCategory, subcategory) => {
  if (!mainCategory && !subcategory) return true;
  if (!mainCategory && subcategory) return false;
  if (!VALID_MAIN_CATEGORIES.includes(mainCategory)) return false;
  if (!subcategory) return true;
  return getSubcategoriesForMain(mainCategory).includes(subcategory);
};

module.exports = {
  MINISTRY_CATEGORIES,
  VALID_MAIN_CATEGORIES,
  getSubcategoriesForMain,
  isValidCategoryPair,
};
