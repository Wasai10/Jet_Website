import { motion } from "framer-motion";
import { Pencil, Trash2, CalendarDays, UsersRound, Sparkles, Users, Repeat, Video } from "lucide-react";
import type { Event } from "@/api/events.service";
import {
  eventUsesReminder,
  getEventMeetingLink,
  getNextMondayOccurrence,
  getRecurringSchedule,
  isEventUpcoming,
  isPausedEvent,
} from "@/constants/ministryCategories";

interface Props {
  events: Event[];
  onEdit: (event: Event) => void;
  onDelete: (event: Event) => void;
  onViewRsvps: (event: Event) => void;
}

function formatDate(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function EventTable({ events, onEdit, onDelete, onViewRsvps }: Props) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center mb-4">
          <CalendarDays className="w-6 h-6 text-muted-foreground/40" />
        </div>
        <p className="text-muted-foreground font-medium">No events found</p>
        <p className="text-muted-foreground/50 text-sm mt-1">Try adjusting your search or filter</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            {["Event & Category", "Location", "Date Range & Time", "Tag", "Status", "Registrations", "Actions"].map((h) => (
              <th
                key={h}
                className="text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-widest px-4 py-3 whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event, i) => {
            const upcoming = isEventUpcoming(event);
            const recurring = getRecurringSchedule(event);
            const paused = isPausedEvent(event);
            const usesReminder = eventUsesReminder(event);
            const meetingLink = getEventMeetingLink(event);
            return (
              <motion.tr
                key={event.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="border-b border-border/50 hover:bg-muted/30 transition-colors group"
              >
                {/* Title & Category */}
                <td className="px-4 py-3.5 max-w-[260px]">
                  <div className="flex items-start gap-2.5">
                    <div
                      className="w-1.5 h-10 rounded-full shrink-0 opacity-80 mt-0.5"
                      style={{ backgroundColor: event.color ?? "#0096FF" }}
                    />
                    <div className="min-w-0">
                      <p className="text-foreground font-bold leading-snug truncate">{event.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {event.mainCategory ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              event.mainCategory === "JET EVENTS"
                                ? "bg-[#0096FF]/15 text-[#0096FF] border-[#0096FF]/30"
                                : "bg-purple-500/15 text-purple-400 border-purple-500/30"
                            }`}
                          >
                            {event.mainCategory === "JET EVENTS" ? (
                              <Sparkles className="w-2.5 h-2.5" />
                            ) : (
                              <Users className="w-2.5 h-2.5" />
                            )}
                            {event.subcategory
                              ? `${event.mainCategory} · ${event.subcategory}`
                              : event.mainCategory}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                            Uncategorised
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Location */}
                <td className="px-4 py-3.5 text-muted-foreground max-w-[160px]">
                  <span className="truncate block">{event.location}</span>
                </td>

                {/* Date Range & Time */}
                <td className="px-4 py-3.5 whitespace-nowrap">
                  {paused ? (
                    <p className="text-amber-400 text-xs font-semibold">
                      Resumes next year 2027
                    </p>
                  ) : recurring?.isWeeklyMonday ? (
                    <>
                      <p className="text-primary text-xs font-semibold inline-flex items-center gap-1.5">
                        <Repeat className="w-3.5 h-3.5 shrink-0" />
                        <span>Every Monday</span>
                      </p>
                      <p className="text-muted-foreground text-[11px]">
                        Next: {formatDate(getNextMondayOccurrence().toISOString())}
                      </p>
                    </>
                  ) : recurring ? (
                    <p className="text-primary text-xs font-semibold inline-flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5 shrink-0" />
                      <span>{recurring.label}</span>
                    </p>
                  ) : (
                    <>
                      <p className="text-foreground/90 text-xs font-semibold">
                        From: {formatDate(event.date)}
                      </p>
                      {event.endDate && (
                        <p className="text-muted-foreground text-xs">
                          To: {formatDate(event.endDate)}
                        </p>
                      )}
                    </>
                  )}
                  {paused ? (
                    <p className="text-muted-foreground text-[11px] mt-0.5">Time: To be communicated</p>
                  ) : (
                    event.time && (
                      <p className="text-amber-400/90 text-[11px] mt-0.5 font-medium">Time: {event.time}</p>
                    )
                  )}
                </td>

                {/* Tag */}
                <td className="px-4 py-3.5">
                  {event.tag ? (
                    <span
                      className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border"
                      style={{
                        color: event.color ?? "#0096FF",
                        borderColor: `${event.color ?? "#0096FF"}33`,
                        backgroundColor: `${event.color ?? "#0096FF"}11`,
                      }}
                    >
                      {event.tag}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/40 text-xs">—</span>
                  )}
                </td>

                {/* Automatic Date-Based Status */}
                <td className="px-4 py-3.5">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg border ${
                      paused
                        ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                        : upcoming
                          ? "bg-primary/15 text-primary border-primary/30"
                          : "bg-slate-500/15 text-slate-400 border-slate-500/25"
                    }`}
                  >
                    {paused ? "Resumes 2027" : upcoming ? "Upcoming" : "Past"}
                  </span>
                </td>

                {/* Registrations / Meeting Link */}
                <td className="px-4 py-3.5">
                  {paused ? (
                    <span className="text-xs text-muted-foreground">Static (2027)</span>
                  ) : usesReminder ? (
                    meetingLink ? (
                      <a
                        href={meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500 hover:text-white transition-all"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Meeting Link</span>
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">Google Calendar</span>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => onViewRsvps(event)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-bold hover:bg-primary hover:text-primary-foreground transition-all cursor-pointer"
                    >
                      <UsersRound className="w-3.5 h-3.5" />
                      <span>View RSVPs</span>
                    </button>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEdit(event)}
                      title="Edit event"
                      className="w-8 h-8 rounded-lg bg-input hover:bg-primary/20 hover:text-primary text-muted-foreground flex items-center justify-center transition-all cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(event)}
                      title="Delete event"
                      className="w-8 h-8 rounded-lg bg-input hover:bg-red-500/20 hover:text-red-400 text-muted-foreground flex items-center justify-center transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
