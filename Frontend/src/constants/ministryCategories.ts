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

export interface RecurringSchedule {
  label: string;
  shortBadge: string;
  subBadge: string;
}

export const RECURRING_SUBCATEGORY_SCHEDULES: Record<string, RecurringSchedule> = {
  "Morning Devotion": {
    label: "Recurrent on Mondays",
    shortBadge: "MON",
    subBadge: "EVERY MONDAY",
  },
  "Virtual Fellowship": {
    label: "Once a month",
    shortBadge: "1×",
    subBadge: "ONCE A MONTH",
  },
};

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

export function getRecurringSchedule(
  eventOrSubcategory?: string | { subcategory?: string | null } | null
): RecurringSchedule | null {
  const sub =
    typeof eventOrSubcategory === "string"
      ? eventOrSubcategory
      : eventOrSubcategory?.subcategory;
  if (!sub) return null;
  return RECURRING_SUBCATEGORY_SCHEDULES[sub] ?? null;
}

export function isEventUpcoming(event: {
  date?: string | null;
  endDate?: string | null;
  subcategory?: string | null;
}): boolean {
  if (getRecurringSchedule(event)) return true;
  const raw = event.endDate || event.date;
  if (!raw) return false;
  const end = new Date(raw);
  if (Number.isNaN(end.getTime())) return false;
  end.setHours(23, 59, 59, 999);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return end >= todayStart;
}
