import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  RefreshCw,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Check,
  RotateCcw,
} from "lucide-react";
import {
  eventsService,
  type Event,
  type CreateEventPayload,
  type UpdateEventPayload,
} from "@/api/events.service";
import {
  MINISTRY_CATEGORIES,
  getCategoryConfig,
  isEventUpcoming,
  type MainCategory,
} from "@/constants/ministryCategories";
import jetSwal from "@/lib/swal";
import EventTable from "./components/EventTable";
import EventModal from "./components/EventModal";
import EventRsvpModal from "./components/EventRsvpModal";
import EventRemindersModal from "./components/EventRemindersModal";

type ModalTarget = Event | "new" | null;
type TimeFilter = "ALL" | "UPCOMING" | "PAST";

const TIME_OPTIONS: { key: TimeFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "UPCOMING", label: "Upcoming" },
  { key: "PAST", label: "Past" },
];

export default function AdminEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedMain, setSelectedMain] = useState<MainCategory | null>(null);
  const [selectedSub, setSelectedSub] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("ALL");
  const [openMenu, setOpenMenu] = useState<MainCategory | null>(null);
  const [modalTarget, setModalTarget] = useState<ModalTarget>(null);
  const [rsvpEvent, setRsvpEvent] = useState<Event | null>(null);
  const [reminderEvent, setReminderEvent] = useState<Event | null>(null);

  const menusRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      setEvents(await eventsService.getAllAdmin());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const closing = openMenu;
        setOpenMenu(null);
        triggerRefs.current[closing]?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const handleToggleMenu = (mainLabel: MainCategory) => {
    setOpenMenu((prev) => (prev === mainLabel ? null : mainLabel));
  };

  const handleSelectCategory = (mainLabel: MainCategory, subLabel: string | null) => {
    setSelectedMain(mainLabel);
    setSelectedSub(subLabel);
    setOpenMenu(null);
  };

  const handleResetFilters = () => {
    setSelectedMain(null);
    setSelectedSub(null);
    setTimeFilter("ALL");
    setSearch("");
    setOpenMenu(null);
  };

  const handleSave = async (
    id: string | null,
    payload: CreateEventPayload | UpdateEventPayload
  ) => {
    if (id === null) {
      await eventsService.create(payload as CreateEventPayload);
    } else {
      await eventsService.update(id, payload as UpdateEventPayload);
    }
    setModalTarget(null);
    await fetchEvents();
    jetSwal.fire({
      icon: "success",
      title: id === null ? "Event Created!" : "Event Updated!",
      text:
        id === null
          ? "The new event has been added successfully."
          : "Event details have been updated.",
      timer: 2200,
      showConfirmButton: false,
    });
  };

  const handleDelete = async (event: Event) => {
    const result = await jetSwal.fire({
      title: "Delete Event?",
      html: `Are you sure you want to remove <strong>${event.title}</strong>?<br/><span style="font-size:0.8125rem;opacity:0.45;display:block;margin-top:4px">This action cannot be undone.</span>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      customClass: {
        popup: "jet-swal-popup",
        title: "jet-swal-title",
        htmlContainer: "jet-swal-content",
        confirmButton: "jet-swal-confirm jet-swal-danger",
        cancelButton: "jet-swal-cancel",
      },
    });

    if (!result.isConfirmed) return;

    jetSwal.fire({
      title: "Deleting event…",
      allowOutsideClick: false,
      showConfirmButton: false,
      customClass: { popup: "jet-swal-popup", title: "jet-swal-title" },
      didOpen: () => jetSwal.showLoading(),
    });

    try {
      await eventsService.remove(event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      jetSwal.fire({
        icon: "success",
        title: "Deleted!",
        text: `"${event.title}" has been removed.`,
        timer: 2200,
        showConfirmButton: false,
      });
    } catch (err) {
      jetSwal.fire({
        icon: "error",
        title: "Failed to Delete",
        text: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = events.filter((e) => {
      if (selectedMain) {
        if (e.mainCategory !== selectedMain) return false;
        if (selectedSub && e.subcategory !== selectedSub) return false;
      }

      if (timeFilter === "UPCOMING" && !isEventUpcoming(e)) return false;
      if (timeFilter === "PAST" && isEventUpcoming(e)) return false;

      if (q) {
        const hit =
          e.title.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q) ||
          (e.tag ?? "").toLowerCase().includes(q) ||
          (e.mainCategory ?? "").toLowerCase().includes(q) ||
          (e.subcategory ?? "").toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });

    if (timeFilter === "UPCOMING") {
      return [...matches].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    }
    if (timeFilter === "PAST") {
      return [...matches].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    }
    return matches;
  }, [events, selectedMain, selectedSub, timeFilter, search]);

  const activeCategoryConfig = getCategoryConfig(selectedMain);
  const activeTimeLabel =
    TIME_OPTIONS.find((opt) => opt.key === timeFilter)?.label ?? "All";
  const hasActiveFilter = selectedMain !== null || timeFilter !== "ALL" || !!search.trim();

  const breadcrumbParts: string[] = [];
  if (selectedMain && activeCategoryConfig) {
    breadcrumbParts.push(selectedMain);
    breadcrumbParts.push(selectedSub ?? activeCategoryConfig.allLabel);
  } else {
    breadcrumbParts.push("All events");
  }
  if (timeFilter !== "ALL") {
    breadcrumbParts.push(activeTimeLabel);
  }

  const editEvent = modalTarget === "new" || modalTarget === null ? null : modalTarget;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-xl font-bold text-foreground">All Events</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {events.length} total {events.length === 1 ? "event" : "events"}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2.5 w-full sm:w-56">
            <Search className="w-4 h-4 text-muted-foreground/60 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events…"
              className="bg-transparent text-sm text-foreground placeholder-muted-foreground/40 outline-none w-full"
            />
          </div>

          {/* Refresh */}
          <button
            type="button"
            onClick={fetchEvents}
            title="Refresh"
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          {/* New Event */}
          <button
            type="button"
            onClick={() => setModalTarget("new")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0096FF] hover:bg-[#0080ee] text-white text-sm font-semibold transition-all shadow-[0_0_16px_rgba(0,150,255,0.25)] cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>New Event</span>
          </button>
        </div>
      </motion.div>

      {/* Two-Button Category Dropdowns & Date-Based Time Switch (Mirrors Frontend Events) */}
      <div className="bg-card border border-border rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Two Separate Category Buttons */}
          <div
            ref={menusRef}
            className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3"
          >
            {MINISTRY_CATEGORIES.map((cat, idx) => {
              const isOpen = openMenu === cat.label;
              const ownsSelection = selectedMain === cat.label;
              const buttonLabel =
                ownsSelection && selectedSub ? `${cat.label} · ${selectedSub}` : cat.label;

              return (
                <div key={cat.id} className="relative min-w-0">
                  <button
                    ref={(el) => {
                      triggerRefs.current[cat.label] = el;
                    }}
                    type="button"
                    onClick={() => handleToggleMenu(cat.label)}
                    aria-expanded={isOpen}
                    aria-haspopup="listbox"
                    className={`w-full md:w-auto min-h-[44px] px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold tracking-wide flex items-center justify-between md:justify-center gap-2 border transition-colors cursor-pointer ${
                      ownsSelection
                        ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                        : isOpen
                          ? "bg-background text-foreground border-primary ring-2 ring-primary/20"
                          : "bg-background/60 border-border text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span className="truncate">{buttonLabel}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {isOpen && (
                    <div
                      role="listbox"
                      aria-label={`${cat.label} subcategories`}
                      className={`absolute top-full mt-2 z-50 min-w-full w-[min(272px,calc(100vw-2rem))] md:w-[272px] max-h-[60vh] overflow-y-auto rounded-xl bg-card border border-border shadow-2xl py-1.5 animate-in fade-in duration-150 ${
                        idx === 0 ? "left-0" : "right-0 md:left-0 md:right-auto"
                      }`}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={ownsSelection && selectedSub === null}
                        onClick={() => handleSelectCategory(cat.label, null)}
                        className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          ownsSelection && selectedSub === null
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "text-foreground hover:bg-muted/60"
                        }`}
                      >
                        <span>{cat.allLabel}</span>
                        {ownsSelection && selectedSub === null && (
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>

                      <div className="my-1 border-b border-border/60" role="separator" />

                      {cat.subcategories.map((sub) => {
                        const isSelected = ownsSelection && selectedSub === sub;
                        return (
                          <button
                            key={sub}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelectCategory(cat.label, sub)}
                            className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-primary text-primary-foreground font-semibold"
                                : "text-foreground hover:bg-muted/60"
                            }`}
                          >
                            <span className="truncate">{sub}</span>
                            {isSelected && (
                              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Automatic Date-Based Time Switch */}
          <div
            role="group"
            aria-label="Filter events by time"
            className="w-full grid grid-cols-3 md:w-auto md:ml-auto md:inline-flex items-center p-1 rounded-xl bg-background/60 border border-border gap-1"
          >
            {TIME_OPTIONS.map((opt) => {
              const active = timeFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setTimeFilter(opt.key)}
                  className={`min-h-[36px] md:min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Selection Summary Line */}
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground pt-0.5">
          <div className="flex items-center gap-3 min-w-0">
            <p className="truncate">
              <span className="font-semibold text-foreground/80">Showing:</span>{" "}
              <span>{breadcrumbParts.join(" > ")}</span>
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
          {!loading && (
            <span className="text-[11px] text-muted-foreground/80 shrink-0">
              {filtered.length} {filtered.length === 1 ? "event" : "events"}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-destructive text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchEvents}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-card backdrop-blur-xl border border-border rounded-2xl overflow-hidden"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 border-2 border-[#0096FF]/15 rounded-full" />
              <div className="absolute inset-0 border-2 border-transparent border-t-[#0096FF] rounded-full animate-spin" />
            </div>
            <p className="text-muted-foreground/60 text-sm">Loading events…</p>
          </div>
        ) : (
          <EventTable
            events={filtered}
            onEdit={(e) => setModalTarget(e)}
            onDelete={handleDelete}
            onViewRsvps={setRsvpEvent}
            onViewReminders={setReminderEvent}
          />
        )}

        {!loading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border">
            <p className="text-muted-foreground/60 text-xs">
              Showing {filtered.length} of {events.length} events
            </p>
          </div>
        )}
      </motion.div>

      {/* Create / Edit modal */}
      <EventModal
        open={modalTarget !== null}
        event={editEvent}
        defaultMainCategory={selectedMain ?? undefined}
        defaultSubcategory={selectedSub ?? undefined}
        onClose={() => setModalTarget(null)}
        onSave={handleSave}
      />
      <EventRsvpModal event={rsvpEvent} onClose={() => setRsvpEvent(null)} />
      <EventRemindersModal event={reminderEvent} onClose={() => setReminderEvent(null)} />
    </div>
  );
}
