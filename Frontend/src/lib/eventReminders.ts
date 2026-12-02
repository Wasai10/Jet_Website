import { getEventMeetingLink, getRecurringSchedule } from "@/constants/ministryCategories";

interface ReminderEventLike {
  title: string;
  description?: string | null;
  location?: string | null;
  date?: string | null;
  time?: string | null;
  subcategory?: string | null;
  meetingLink?: string | null;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function parseSingleTime(raw: string): { hour: number; minute: number } | null {
  const m = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;
  let hour = parseInt(m[1], 10);
  const minute = m[2] ? parseInt(m[2], 10) : 0;
  const meridiem = m[3]?.toUpperCase();
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

function parseTimeRange(
  timeStr?: string | null,
  isMorningDevotion = false
): { startHour: number; startMinute: number; endHour: number; endMinute: number } {
  const fallback = isMorningDevotion
    ? { startHour: 5, startMinute: 0, endHour: 5, endMinute: 30 }
    : { startHour: 19, startMinute: 0, endHour: 20, endMinute: 0 };

  if (!timeStr) return fallback;
  const parts = timeStr.split(/[-–—to]+/i).map((s) => s.trim()).filter(Boolean);
  const start = parts[0] ? parseSingleTime(parts[0]) : null;
  if (!start) return fallback;

  const end = parts[1] ? parseSingleTime(parts[1]) : null;
  if (end) {
    return {
      startHour: start.hour,
      startMinute: start.minute,
      endHour: end.hour,
      endMinute: end.minute,
    };
  }

  const endTotal = start.hour * 60 + start.minute + (isMorningDevotion ? 30 : 60);
  return {
    startHour: start.hour,
    startMinute: start.minute,
    endHour: Math.floor(endTotal / 60) % 24,
    endMinute: endTotal % 60,
  };
}

function getNextMondayDate(): Date {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon
  const daysUntilMonday = day === 1 ? 0 : (8 - day) % 7;
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilMonday);
  return next;
}

function formatLocalStamp(d: Date, hour: number, minute: number): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hour)}${pad(minute)}00`;
}

function getBaseOccurrenceDate(event: ReminderEventLike): Date {
  const recurring = getRecurringSchedule(event);
  if (recurring?.rrule.includes("BYDAY=MO")) {
    return getNextMondayDate();
  }
  if (event.date) {
    const parsed = new Date(event.date);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function buildGoogleCalendarUrl(event: ReminderEventLike): string {
  const recurring = getRecurringSchedule(event);
  const meetingLink = getEventMeetingLink(event);
  const isMorningDevotion = Boolean(recurring?.rrule.includes("BYDAY=MO"));
  const baseDate = getBaseOccurrenceDate(event);
  const { startHour, startMinute, endHour, endMinute } = parseTimeRange(event.time, isMorningDevotion);

  const startStamp = formatLocalStamp(baseDate, startHour, startMinute);
  const endStamp = formatLocalStamp(baseDate, endHour, endMinute);

  const detailsLines = [
    event.description?.trim(),
    meetingLink ? `Join meeting: ${meetingLink}` : null,
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${startStamp}/${endStamp}`,
    ctz: "Africa/Nairobi",
    details: detailsLines.join("\n\n"),
    location: meetingLink || event.location || "Online",
  });

  if (recurring?.rrule) {
    params.set("recur", `RRULE:${recurring.rrule}`);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function downloadEventIcs(event: ReminderEventLike): void {
  const recurring = getRecurringSchedule(event);
  const meetingLink = getEventMeetingLink(event);
  const isMorningDevotion = Boolean(recurring?.rrule.includes("BYDAY=MO"));
  const baseDate = getBaseOccurrenceDate(event);
  const { startHour, startMinute, endHour, endMinute } = parseTimeRange(event.time, isMorningDevotion);

  const startStamp = formatLocalStamp(baseDate, startHour, startMinute);
  const endStamp = formatLocalStamp(baseDate, endHour, endMinute);
  const nowUtc = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

  const descriptionParts = [
    event.description?.trim(),
    meetingLink ? `Join meeting: ${meetingLink}` : null,
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JET Ministries International//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@jetinternationalministries.org`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART;TZID=Africa/Nairobi:${startStamp}`,
    `DTEND;TZID=Africa/Nairobi:${endStamp}`,
    ...(recurring?.rrule ? [`RRULE:${recurring.rrule}`] : []),
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n\n"))}`,
    `LOCATION:${escapeIcsText(meetingLink || event.location || "Online")}`,
    ...(meetingLink ? [`URL:${meetingLink}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Reminder: ${event.title} starts in 15 minutes`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "jet-event";
  a.href = url;
  a.download = `${slug}-reminder.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
