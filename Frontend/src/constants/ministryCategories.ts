export const MINISTRY_CATEGORIES = [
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
] as const;

export type MainCategoryConfig = (typeof MINISTRY_CATEGORIES)[number];
export type MainCategory = MainCategoryConfig["label"];
export type Subcategory = MainCategoryConfig["subcategories"][number];

export const MAIN_CATEGORY_LABELS: MainCategory[] = MINISTRY_CATEGORIES.map((c) => c.label);

export function getCategoryConfig(mainCategory?: string | null): MainCategoryConfig | undefined {
  if (!mainCategory) return undefined;
  return MINISTRY_CATEGORIES.find((c) => c.label === mainCategory);
}

export function getSubcategoriesForMain(mainCategory?: string | null): readonly string[] {
  return getCategoryConfig(mainCategory)?.subcategories ?? [];
}
