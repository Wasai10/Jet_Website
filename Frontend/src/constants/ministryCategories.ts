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
] as const;

export interface RecurringSchedule {
  label: string;
  shortBadge: string;
  subBadge: string;
  defaultMeetingLink?: string;
  usesReminderInsteadOfRsvp?: boolean;
  isWeeklyMonday?: boolean;
  isPausedUntilNextYear?: boolean;
  pausedNotice?: string;
  rrule: string;
}

export const RECURRING_SUBCATEGORY_SCHEDULES: Record<string, RecurringSchedule> = {
  "Morning Devotion": {
    label: "Every Monday",
    shortBadge: "MON",
    subBadge: "EVERY MONDAY",
    defaultMeetingLink: "https://meet.google.com/iyk-rvrh-tvw",
    usesReminderInsteadOfRsvp: true,
    isWeeklyMonday: true,
    rrule: "FREQ=WEEKLY;BYDAY=MO",
  },
  "Virtual Fellowship": {
    label: "Resumes next year (2027)",
    shortBadge: "2027",
    subBadge: "RESUMES 2027",
    usesReminderInsteadOfRsvp: false,
    isPausedUntilNextYear: true,
    pausedNotice: "Resumes next year 2027",
    rrule: "FREQ=MONTHLY",
  },
};

export type MainCategoryConfig = (typeof MINISTRY_CATEGORIES)[number];
export type MainCategory = MainCategoryConfig["label"];
export type Subcategory = MainCategoryConfig["subcategories"][number];

export const MAIN_CATEGORY_LABELS: MainCategory[] = MINISTRY_CATEGORIES.map((c) => c.label);

const GALLERY_EXCLUDED_SUBCATEGORIES = new Set<string>([
  "Morning Devotion",
  "Virtual Fellowship",
]);

export const GALLERY_CATEGORIES = MINISTRY_CATEGORIES.map((cat) => ({
  ...cat,
  subcategories: cat.subcategories.filter(
    (sub) => !GALLERY_EXCLUDED_SUBCATEGORIES.has(sub)
  ),
}));

export function getCategoryConfig(mainCategory?: string | null): MainCategoryConfig | undefined {
  if (!mainCategory) return undefined;
  return MINISTRY_CATEGORIES.find((c) => c.label === mainCategory);
}

export function getSubcategoriesForMain(mainCategory?: string | null): readonly string[] {
  return getCategoryConfig(mainCategory)?.subcategories ?? [];
}

/**
 * Computes the real upcoming Monday in East African Time (UTC+3 / Africa/Nairobi).
 * If today is Monday before 05:30 EAT, returns today; otherwise rolls forward to the next Monday.
 */
export function getNextMondayOccurrence(now: Date = new Date()): Date {
  // Convert current instant into EAT (UTC+3) wall-clock date/time
  const eatMs = now.getTime() + 3 * 60 * 60 * 1000;
  const eat = new Date(eatMs);
  const day = eat.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const hour = eat.getUTCHours();
  const minute = eat.getUTCMinutes();

  let daysUntilMonday = (8 - day) % 7;
  // If today is Monday and Morning Devotion (5:00-5:30 AM EAT) has already ended, advance 7 days
  if (day === 1 && (hour > 5 || (hour === 5 && minute >= 30))) {
    daysUntilMonday = 7;
  }

  return new Date(
    eat.getUTCFullYear(),
    eat.getUTCMonth(),
    eat.getUTCDate() + daysUntilMonday
  );
}

export function getRecurringSchedule(
  eventOrSubcategory?: string | { subcategory?: string | null; title?: string | null } | null
): RecurringSchedule | null {
  if (!eventOrSubcategory) return null;
  if (typeof eventOrSubcategory === "string") {
    return RECURRING_SUBCATEGORY_SCHEDULES[eventOrSubcategory] ?? null;
  }
  if (eventOrSubcategory.subcategory && RECURRING_SUBCATEGORY_SCHEDULES[eventOrSubcategory.subcategory]) {
    return RECURRING_SUBCATEGORY_SCHEDULES[eventOrSubcategory.subcategory];
  }
  const titleLower = (eventOrSubcategory.title ?? "").trim().toLowerCase();
  if (titleLower.includes("morning devotion")) {
    return RECURRING_SUBCATEGORY_SCHEDULES["Morning Devotion"];
  }
  if (titleLower.includes("virtual conference") || titleLower.includes("virtual fellowship")) {
    return RECURRING_SUBCATEGORY_SCHEDULES["Virtual Fellowship"];
  }
  return null;
}

export function isPausedEvent(event?: {
  subcategory?: string | null;
  title?: string | null;
} | null): boolean {
  return Boolean(getRecurringSchedule(event)?.isPausedUntilNextYear);
}

export function getEventMeetingLink(event?: {
  meetingLink?: string | null;
  subcategory?: string | null;
  title?: string | null;
} | null): string | null {
  if (!event || isPausedEvent(event)) return null;
  const direct = event.meetingLink?.trim();
  if (direct) return direct;
  return getRecurringSchedule(event)?.defaultMeetingLink ?? null;
}

export function eventUsesReminder(event?: {
  meetingLink?: string | null;
  subcategory?: string | null;
  title?: string | null;
} | null): boolean {
  if (!event || isPausedEvent(event)) return false;
  if (getRecurringSchedule(event)?.usesReminderInsteadOfRsvp) return true;
  return Boolean(event.meetingLink?.trim());
}

export function isEventUpcoming(event: {
  date?: string | null;
  endDate?: string | null;
  subcategory?: string | null;
  title?: string | null;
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
