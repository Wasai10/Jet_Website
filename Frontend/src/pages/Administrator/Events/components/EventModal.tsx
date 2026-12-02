import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CalendarPlus, Save, Star, Repeat } from "lucide-react";
import {
  type Event,
  type CreateEventPayload,
  type UpdateEventPayload,
  type EventOwnership,
} from "@/api/events.service";
import {
  MINISTRY_CATEGORIES,
  getSubcategoriesForMain,
  getRecurringSchedule,
  isEventUpcoming,
  type MainCategory,
} from "@/constants/ministryCategories";

interface Props {
  open: boolean;
  event: Event | null;
  defaultMainCategory?: MainCategory;
  defaultSubcategory?: string;
  onClose: () => void;
  onSave: (id: string | null, payload: CreateEventPayload | UpdateEventPayload) => Promise<void>;
}

function toDateInput(val?: string | null): string {
  if (!val) return "";
  return new Date(val).toISOString().slice(0, 10);
}

const inputCls =
  "w-full bg-input border border-border rounded-xl px-4 py-3 text-foreground placeholder-muted-foreground/40 text-sm outline-none focus:border-primary/50 focus:shadow-[0_0_0_3px_rgba(0,150,255,0.1)] transition-all";
const labelCls = "text-[11px] font-semibold text-muted-foreground uppercase tracking-widest";

export default function EventModal({
  open,
  event,
  defaultMainCategory,
  defaultSubcategory,
  onClose,
  onSave,
}: Props) {
  const isCreate = open && event === null;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [time, setTime] = useState("");
  const [tag, setTag] = useState("");
  const [color, setColor] = useState("");
  const [mainCategory, setMainCategory] = useState<MainCategory>(MINISTRY_CATEGORIES[0].label);
  const [subcategory, setSubcategory] = useState<string>(MINISTRY_CATEGORIES[0].subcategories[0]);
  const [meetingLink, setMeetingLink] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [featured, setFeatured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const d = toDateInput(event?.date);
    const ed = toDateInput(event?.endDate);
    setTitle(event?.title ?? "");
    setDescription(event?.description ?? "");
    setLocation(event?.location ?? "");
    setDate(d);
    setEndDate(ed);
    setTime(event?.time ?? "");
    setTag(event?.tag ?? "");
    setColor(event?.color ?? "");

    const initialMain: MainCategory =
      (event?.mainCategory as MainCategory | null) ??
      defaultMainCategory ??
      MINISTRY_CATEGORIES[0].label;
    const allowedSubs = getSubcategoriesForMain(initialMain);
    const candidateSub = event?.subcategory ?? defaultSubcategory ?? allowedSubs[0] ?? "";
    const initialSub = allowedSubs.includes(candidateSub) ? candidateSub : (allowedSubs[0] ?? "");

    setMainCategory(initialMain);
    setSubcategory(initialSub);
    const defaultLink = getRecurringSchedule(initialSub)?.defaultMeetingLink ?? "";
    setMeetingLink(event?.meetingLink ?? defaultLink);
    setCoverImage(event?.coverImage ?? (Array.isArray(event?.images) ? event.images[0] : ""));
    setFeatured(event?.featured ?? false);
    setError("");
  }, [event, open, defaultMainCategory, defaultSubcategory]);

  const handleMainCategoryChange = (nextMain: MainCategory) => {
    setMainCategory(nextMain);
    const nextSubs = getSubcategoriesForMain(nextMain);
    const nextSub = nextSubs[0] ?? "";
    setSubcategory(nextSub);
    const defaultLink = getRecurringSchedule(nextSub)?.defaultMeetingLink;
    if (defaultLink && !meetingLink.trim()) {
      setMeetingLink(defaultLink);
    }
  };

  const handleSubcategoryChange = (nextSub: string) => {
    setSubcategory(nextSub);
    const defaultLink = getRecurringSchedule(nextSub)?.defaultMeetingLink;
    if (defaultLink && !meetingLink.trim()) {
      setMeetingLink(defaultLink);
    }
  };

  const recurringSchedule = getRecurringSchedule(subcategory);
  const derivedUpcoming = recurringSchedule
    ? true
    : date
      ? isEventUpcoming({ date, endDate: endDate || null, subcategory })
      : true;
  const derivedOwnership: EventOwnership =
    mainCategory === "JET EVENTS" ? "JET" : "PARTNERSHIP";

  const canSave =
    !!title.trim() &&
    !!description.trim() &&
    !!location.trim() &&
    (!!recurringSchedule || !!date) &&
    !!mainCategory &&
    !!subcategory;

  const handleSave = async () => {
    if (!canSave) return;
    setError("");
    setLoading(true);
    try {
      const resolvedDate = recurringSchedule
        ? (date || new Date().toISOString().slice(0, 10))
        : date;
      const payload: CreateEventPayload = {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        date: resolvedDate,
        endDate: recurringSchedule ? null : (endDate || null),
        time: time.trim() || undefined,
        tag: tag.trim() || undefined,
        color: color || undefined,
        type: derivedUpcoming ? "UPCOMING" : "PAST",
        ownership: derivedOwnership,
        mainCategory,
        subcategory,
        meetingLink: meetingLink.trim() || null,
        coverImage: coverImage.trim() || undefined,
        featured,
      };
      await onSave(event?.id ?? null, payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="bg-card border border-border rounded-3xl w-full max-w-2xl shadow-[0_40px_80px_rgba(0,0,0,0.6)] pointer-events-auto max-h-[90vh] flex flex-col">

              {/* Header */}
              <div className="flex items-center justify-between px-7 pt-7 pb-5 border-b border-border shrink-0">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${isCreate ? "bg-primary/15 border-primary/30" : "bg-input border-border"}`}>
                    {isCreate
                      ? <CalendarPlus className="w-4 h-4 text-primary" />
                      : <Save className="w-4 h-4 text-muted-foreground" />}
                  </div>
                  <div>
                    <h3 className="text-foreground font-bold text-lg leading-none">
                      {isCreate ? "New Event" : "Edit Event"}
                    </h3>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      {isCreate ? "Add a ministry or partnership event" : "Update event details"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-xl bg-input hover:bg-muted/50 text-muted-foreground hover:text-foreground flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable body */}
              <div className="overflow-y-auto px-7 py-5 space-y-4 flex-1">
                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                    {error}
                  </div>
                )}

                {/* Main Category & Subcategory Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={labelCls}>
                      Main Category <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={mainCategory}
                      onChange={(e) => handleMainCategoryChange(e.target.value as MainCategory)}
                      className={`${inputCls} cursor-pointer`}
                    >
                      {MINISTRY_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.label}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className={labelCls}>
                      Subcategory <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={subcategory}
                      onChange={(e) => handleSubcategoryChange(e.target.value)}
                      className={`${inputCls} cursor-pointer`}
                    >
                      {getSubcategoriesForMain(mainCategory).map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <label className={labelCls}>
                    Title <span className="text-red-400">*</span>
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Annual JET Missions & Outreach"
                    className={inputCls}
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className={labelCls}>
                    Description <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What's this event about?"
                    rows={3}
                    className={`${inputCls} resize-none`}
                  />
                </div>

                {/* Location */}
                <div className="space-y-1.5">
                  <label className={labelCls}>
                    Location <span className="text-red-400">*</span>
                  </label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Online or JET Main Auditorium"
                    className={inputCls}
                  />
                </div>

                {/* Recurring / Online Meeting Link (shown for Morning Devotion, Virtual Fellowship, or events with a link) */}
                {(recurringSchedule || meetingLink) && (
                  <div className="space-y-1.5">
                    <label className={labelCls}>
                      Meeting Link{" "}
                      <span className="text-muted-foreground/40 normal-case font-normal">
                        (replaces RSVP with Join + Remind Me)
                      </span>
                    </label>
                    <input
                      type="url"
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      placeholder="https://meet.google.com/..."
                      className={inputCls}
                    />
                  </div>
                )}

                {/* Date / Recurring Schedule */}
                {recurringSchedule ? (
                  <div className="space-y-1.5">
                    <label className={labelCls}>Date / Schedule</label>
                    <div className="flex items-center justify-between gap-3 bg-primary/10 border border-primary/25 rounded-xl px-4 py-3">
                      <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                        <Repeat className="w-4 h-4 text-primary shrink-0" />
                        <span>{recurringSchedule.label}</span>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border bg-primary/15 text-primary border-primary/30 shrink-0">
                        Upcoming
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className={labelCls}>
                          From Date <span className="text-red-400">*</span>
                        </label>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className={`${inputCls} dark:[color-scheme:dark] [color-scheme:light]`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className={labelCls}>
                          To Date <span className="text-muted-foreground/40 normal-case font-normal">(optional)</span>
                        </label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className={`${inputCls} dark:[color-scheme:dark] [color-scheme:light]`}
                        />
                      </div>
                    </div>
                    {date && (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-2">
                        <span>Automatic status from date:</span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                            derivedUpcoming
                              ? "bg-primary/15 text-primary border-primary/30"
                              : "bg-slate-500/15 text-slate-400 border-slate-500/25"
                          }`}
                        >
                          {derivedUpcoming ? "Upcoming" : "Past"}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {/* Time + Tag */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={labelCls}>
                      Time <span className="text-muted-foreground/40 normal-case font-normal">(e.g. 09:00 AM – 05:00 PM)</span>
                    </label>
                    <input
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      placeholder="e.g. 09:00 AM – 05:00 PM"
                      className={inputCls}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={labelCls}>Tag</label>
                    <input
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      placeholder="e.g. Mission, Youth, Prayer"
                      className={inputCls}
                    />
                  </div>
                </div>

                {/* Background Cover Image Photo URL */}
                <div className="space-y-1.5">
                  <label className={labelCls}>Background Photo Image URL</label>
                  <input
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className={inputCls}
                  />
                  <p className="text-[10px] text-muted-foreground">URL of cover background photo displayed on event cards.</p>
                </div>

                {/* Featured toggle */}
                <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Star
                      className={`w-4 h-4 transition-colors ${featured ? "text-amber-400 fill-amber-400" : "text-muted-foreground/50"}`}
                    />
                    <span className="text-sm font-medium text-foreground/70">Featured Event</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFeatured(!featured)}
                    className={`relative w-11 h-6 rounded-full border transition-all duration-300 cursor-pointer ${
                      featured ? "bg-[#0096FF] border-[#0096FF]" : "bg-muted/60 border-border"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-300 ${
                        featured ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div className="flex gap-3 px-7 py-5 border-t border-border shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1 py-3 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:border-border disabled:opacity-40 text-sm font-medium transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={loading || !canSave}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0096FF] hover:bg-[#0080ee] disabled:opacity-40 text-white text-sm font-semibold transition-all shadow-md cursor-pointer"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : isCreate ? (
                    <>
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Create Event</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
