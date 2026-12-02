import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar, MapPin, Clock, ArrowRight,
  CalendarX2, ChevronRight, ChevronDown, ChevronUp, Check, Star, Sparkles, Users,
  Video, Bell, ExternalLink, Download, X, CheckCircle2
} from 'lucide-react';
import { eventsService } from '@/api/events.service';
import {
  MINISTRY_CATEGORIES,
  getCategoryConfig,
  getRecurringSchedule,
  getEventMeetingLink,
  eventUsesReminder,
  isEventUpcoming,
} from '@/constants/ministryCategories';
import { buildGoogleCalendarUrl, downloadEventIcs } from '@/lib/eventReminders';

// ── Config ───────────────────────────────────────────────────────────────────

const TYPE = {
  UPCOMING:        { label: 'Upcoming',   color: '#0096FF', bg: 'rgba(0,150,255,0.1)',   gradient: 'from-[#00172b] to-[#00345e]' },
  PAST:            { label: 'Past',       color: '#64748B', bg: 'rgba(100,116,139,0.1)', gradient: 'from-[#0f172a] to-[#1e293b]' },
  HOME_FELLOWSHIP: { label: 'Fellowship', color: '#A855F7', bg: 'rgba(168,85,247,0.1)',  gradient: 'from-[#180830] to-[#3b0d6b]' },
  WORSHIP:         { label: 'Worship',    color: '#F59E0B', bg: 'rgba(245,158,11,0.1)',  gradient: 'from-[#2d1a00] to-[#5c3a00]' },
  CONFERENCE:      { label: 'Conference', color: '#EC4899', bg: 'rgba(236,72,153,0.1)',  gradient: 'from-[#2d0a1a] to-[#5c1535]' },
  OUTREACH:        { label: 'Outreach',   color: '#14B8A6', bg: 'rgba(20,184,166,0.1)', gradient: 'from-[#002d2a] to-[#005c54]' },
  YOUTH:           { label: 'Youth',      color: '#EF4444', bg: 'rgba(239,68,68,0.1)',   gradient: 'from-[#2d0000] to-[#5c0000]' },
  PRAYER:          { label: 'Prayer',     color: '#87CEEB', bg: 'rgba(135,206,235,0.1)', gradient: 'from-[#001a2d] to-[#003459]' },
  SPECIAL:         { label: 'Special',    color: '#6366F1', bg: 'rgba(99,102,241,0.1)',  gradient: 'from-[#0f0a2d] to-[#1e1459]' },
};

const TIME_OPTIONS = [
  { key: 'ALL', label: 'All' },
  { key: 'UPCOMING', label: 'Upcoming' },
  { key: 'PAST', label: 'Past' },
];

const FALLBACK_POSTERS = [
  'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=1200&q=80',
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function parseDateParts(iso) {
  const d = new Date(iso);
  return {
    day:   String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase(),
    year:  String(d.getFullYear()),
  };
}

function checkIsJetEvent(event) {
  if (event.mainCategory === 'JET EVENTS') return true;
  if (event.mainCategory === 'PARTNERSHIPS') return false;
  if (event.ownership === 'JET') return true;
  if (event.ownership === 'PARTNERSHIP') return false;
  const titleLower = (event.title || '').toLowerCase();
  const tagLower = (event.tag || '').toLowerCase();
  return (
    titleLower.includes('mission') ||
    titleLower.includes('ossen') ||
    titleLower.includes('impact conference') ||
    titleLower.includes('house fellowship') ||
    tagLower.includes('mission') ||
    event.type === 'HOME_FELLOWSHIP'
  );
}

function getEventCover(event, index = 0) {
  return event.coverImage || event.images?.[0] || FALLBACK_POSTERS[index % FALLBACK_POSTERS.length];
}

function formatDateRange(event) {
  const recurring = getRecurringSchedule(event);
  if (recurring) return recurring.label;
  const startStr = fmtDate(event.date);
  if (event.endDate) {
    const endStr = fmtDate(event.endDate);
    if (startStr === endStr) return `From: ${startStr}`;
    return `From: ${startStr} To: ${endStr}`;
  }
  return `From: ${startStr}`;
}

// ── Skeletons ─────────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="rounded-2xl overflow-hidden border border-border animate-pulse bg-card">
      <div className="aspect-[16/9] bg-muted" />
      <div className="p-5 space-y-3">
        <div className="h-3 bg-muted rounded-full w-24" />
        <div className="h-5 bg-muted/80 rounded-full w-3/4" />
        <div className="h-3 bg-muted rounded-full w-2/5" />
      </div>
    </div>
  );
}

function EmptyState({ onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
        <CalendarX2 className="w-6 h-6 text-primary" />
      </div>
      <div className="space-y-1">
        <p className="text-foreground font-semibold text-base">
          No events match this selection yet.
        </p>
        <p className="text-muted-foreground text-sm max-w-xs">
          Try a different category or time filter, or view all listed events.
        </p>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20 cursor-pointer"
      >
        View all events
      </button>
    </div>
  );
}

// ── Ownership Pill Component ──────────────────────────────────────────────────

function OwnershipBadge({ isJet }) {
  if (isJet) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0096FF]/20 text-[#0096FF] border border-[#0096FF]/40 shadow-[0_0_12px_rgba(0,150,255,0.2)]">
        <Sparkles className="w-3 h-3" /> JET Event
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30">
      <Users className="w-3 h-3" /> Partnership
    </span>
  );
}

// ── Event Card Component ──────────────────────────────────────────────────────

function EventCard({ event, index, onOpenReminder }) {
  const isPast = !isEventUpcoming(event);
  const cfg = isPast ? TYPE.PAST : TYPE.UPCOMING;
  const cover = getEventCover(event, index);
  const recurring = getRecurringSchedule(event);
  const meetingLink = getEventMeetingLink(event);
  const usesReminder = eventUsesReminder(event);
  const { day, month, year } = parseDateParts(event.date);
  const isJet = checkIsJetEvent(event);
  const dateRangeText = formatDateRange(event);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group flex flex-col rounded-2xl overflow-hidden border border-border bg-card hover:border-primary/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/10"
    >
      {/* Cover Background Photo */}
      <div className="relative aspect-[16/9] overflow-hidden flex-shrink-0 bg-slate-900">
        <img
          src={cover}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />

        {/* Date Overlay */}
        {recurring ? (
          <div className="absolute bottom-3 left-4 flex items-end gap-2">
            <span className="text-3xl font-black text-white leading-none drop-shadow">
              {recurring.shortBadge}
            </span>
            <div className="flex flex-col mb-0.5 drop-shadow">
              <span className="text-[11px] font-extrabold leading-tight text-[#0096FF]">
                {recurring.subBadge}
              </span>
            </div>
          </div>
        ) : (
          <div className="absolute bottom-3 left-4 flex items-end gap-2">
            <span className="text-4xl font-black text-white leading-none drop-shadow">{day}</span>
            <div className="flex flex-col mb-0.5 drop-shadow">
              <span className="text-xs font-extrabold leading-tight text-[#0096FF]">{month}</span>
              <span className="text-white/60 text-[10px] leading-tight">{year}</span>
            </div>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <OwnershipBadge isJet={isJet} />
          <span
            className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full backdrop-blur-md"
            style={{ background: 'rgba(0,0,0,0.6)', color: cfg.color, border: `1px solid ${cfg.color}50` }}
          >
            {cfg.label}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-5">
        <h3 className="text-foreground font-bold text-base leading-snug mb-2 line-clamp-2 group-hover:text-primary transition-colors">
          {event.title}
        </h3>

        {event.description && (
          <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2 mb-4 flex-1">
            {event.description}
          </p>
        )}

        {/* Date, Time & Location Meta */}
        <div className="mt-auto pt-3 border-t border-border space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5 font-medium text-foreground/80">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">{dateRangeText}</span>
          </div>

          {event.time && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Time: {event.time}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="truncate">{event.location}</span>
            </div>

            {!isPast && (
              usesReminder ? (
                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  {meetingLink && (
                    <a
                      href={meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all shadow-md hover:shadow-primary/25 cursor-pointer active:scale-95"
                    >
                      <Video className="w-3.5 h-3.5 shrink-0" />
                      <span>Join</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenReminder(event)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl bg-primary/10 border border-primary/30 text-primary font-bold text-xs hover:bg-primary/20 transition-all cursor-pointer active:scale-95"
                  >
                    <Bell className="w-3.5 h-3.5 shrink-0" />
                    <span>Remind Me</span>
                  </button>
                </div>
              ) : (
                <Link
                  to={`/events/${event.id}/rsvp`}
                  className="shrink-0 inline-flex items-center gap-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all shadow-md hover:shadow-primary/25 cursor-pointer active:scale-95"
                >
                  <span>Register NOW</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Hero Banner Event ─────────────────────────────────────────────────────────

function FeaturedHeroEvent({ event, onOpenReminder }) {
  const cover = getEventCover(event, 0);
  const isJet = checkIsJetEvent(event);
  const isPast = !isEventUpcoming(event);
  const meetingLink = getEventMeetingLink(event);
  const usesReminder = eventUsesReminder(event);
  const dateRangeText = formatDateRange(event);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative w-full rounded-3xl overflow-hidden border border-border bg-slate-900 group shadow-2xl mb-10"
      style={{ minHeight: 400 }}
    >
      <img
        src={cover}
        alt={event.title}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-103"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/20" />

      <div className="relative z-10 p-8 md:p-12 flex flex-col justify-end min-h-[400px]">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <OwnershipBadge isJet={isJet} />
          {event.featured && (
            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center gap-1">
              <Star className="w-3 h-3 fill-amber-300" /> Featured Event
            </span>
          )}
        </div>

        <h2 className="text-3xl md:text-5xl font-black text-white leading-tight mb-4 max-w-3xl">
          {event.title}
        </h2>

        <p className="text-white/80 text-sm md:text-base leading-relaxed max-w-2xl mb-6 line-clamp-2">
          {event.description}
        </p>

        <div className="flex flex-wrap items-center gap-6 text-sm text-white/90 mb-8">
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10">
            <Calendar className="w-4 h-4 text-[#0096FF]" />
            <span className="font-semibold">{dateRangeText}</span>
          </div>

          {event.time && (
            <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Time: {event.time}</span>
            </div>
          )}

          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10">
            <MapPin className="w-4 h-4 text-teal-400" />
            <span>{event.location}</span>
          </div>
        </div>

        {!isPast && (
          usesReminder ? (
            <div className="flex flex-wrap items-center gap-3">
              {meetingLink && (
                <a
                  href={meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#0096FF] hover:bg-[#0080ee] text-white font-bold text-sm shadow-[0_0_24px_rgba(0,150,255,0.4)] transition-all hover:scale-105"
                >
                  <Video className="w-4 h-4" />
                  <span>Join Meeting</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onOpenReminder(event)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/25 backdrop-blur-md transition-all cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span>Set Reminder</span>
              </button>
            </div>
          ) : (
            <div>
              <Link
                to={`/events/${event.id}/rsvp`}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#0096FF] hover:bg-[#0080ee] text-white font-bold text-sm shadow-[0_0_24px_rgba(0,150,255,0.4)] transition-all hover:scale-105"
              >
                <span>Register NOW</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )
        )}
      </div>
    </motion.div>
  );
}

// ── Reminder Modal ────────────────────────────────────────────────────────────

function EventReminderModal({ event, onClose }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!event) return;
    setFullName('');
    setEmail('');
    setSaved(false);
    setErrMsg('');
  }, [event]);

  if (!event) return null;

  const meetingLink = getEventMeetingLink(event);
  const scheduleText = formatDateRange(event);
  const googleCalUrl = buildGoogleCalendarUrl(event);

  const handleEmailReminder = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setErrMsg('');
    try {
      await eventsService.subscribeReminder(event.id, {
        fullName: fullName.trim() || undefined,
        email: email.trim(),
      });
      setSaved(true);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Could not save reminder.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl bg-card border border-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h3 className="text-foreground font-bold text-base leading-snug truncate">
                {event.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {scheduleText}{event.time ? ` · ${event.time}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder dialog"
            className="w-8 h-8 rounded-xl bg-input hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Meeting Link */}
          {meetingLink && (
            <div className="rounded-2xl bg-primary/10 border border-primary/25 p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Recurring Meeting Link
                </p>
                <p className="text-xs text-foreground/80 truncate mt-0.5">{meetingLink}</p>
              </div>
              <a
                href={meetingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Join</span>
              </a>
            </div>
          )}

          {/* Instant Automatic Calendar Alerts */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Automatic Phone &amp; Calendar Alerts
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={googleCalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors shadow-sm"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Google Calendar</span>
              </a>
              <button
                type="button"
                onClick={() => downloadEventIcs(event)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-input border border-border text-foreground text-xs font-bold hover:bg-muted/70 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Apple / Outlook (.ics)</span>
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Adds a recurring reminder with the meeting link directly to your calendar.
            </p>
          </div>

          {/* Email Reminder Signup */}
          <div className="pt-4 border-t border-border space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Or Get Email Reminders
            </p>
            {saved ? (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 flex items-center gap-2.5 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>You’re subscribed for {event.title} reminders!</span>
              </div>
            ) : (
              <form onSubmit={handleEmailReminder} className="space-y-2.5">
                {errMsg && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                    {errMsg}
                  </p>
                )}
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name (optional)"
                  className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 outline-none focus:border-primary/60"
                />
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 min-w-0 bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 outline-none focus:border-primary/60"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="shrink-0 min-h-[42px] px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Saving…' : 'Notify Me'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMain, setSelectedMain] = useState(null);
  const [selectedSub, setSelectedSub] = useState(null);
  const [timeFilter, setTimeFilter] = useState('ALL');
  const [openMenu, setOpenMenu] = useState(null);
  const [reminderEvent, setReminderEvent] = useState(null);

  const menusRef = useRef(null);
  const triggerRefs = useRef({});

  const load = useCallback(async () => {
    try {
      const data = await eventsService.getAll();
      setEvents(data);
    } catch (e) {
      setError(e?.message ?? 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Close open dropdown on outside click or Escape key
  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (e) => {
      if (menusRef.current && !menusRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        const closingMenu = openMenu;
        setOpenMenu(null);
        triggerRefs.current[closingMenu]?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const handleToggleMenu = (mainLabel) => {
    setOpenMenu((prev) => (prev === mainLabel ? null : mainLabel));
  };

  const handleSelectCategory = (mainLabel, subLabel) => {
    setSelectedMain(mainLabel);
    setSelectedSub(subLabel);
    setOpenMenu(null);
  };

  const handleResetAll = () => {
    setSelectedMain(null);
    setSelectedSub(null);
    setTimeFilter('ALL');
    setOpenMenu(null);
  };

  const filtered = useMemo(() => {
    const matches = events.filter((e) => {
      if (selectedMain) {
        if (e.mainCategory !== selectedMain) return false;
        if (selectedSub && e.subcategory !== selectedSub) return false;
      }

      if (timeFilter === 'UPCOMING') return isEventUpcoming(e);
      if (timeFilter === 'PAST') return !isEventUpcoming(e);
      return true;
    });

    if (timeFilter === 'UPCOMING') {
      return [...matches].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    }

    if (timeFilter === 'PAST') {
      return [...matches].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    }

    return matches;
  }, [events, selectedMain, selectedSub, timeFilter]);

  const activeCategoryConfig = getCategoryConfig(selectedMain);
  const isViewingAllDefault = selectedMain === null && timeFilter === 'ALL';
  const featuredHero = filtered.find((e) => e.featured) || filtered[0];

  const activeTimeLabel =
    TIME_OPTIONS.find((opt) => opt.key === timeFilter)?.label ?? 'All';

  const breadcrumbParts = [];
  if (selectedMain && activeCategoryConfig) {
    breadcrumbParts.push(selectedMain);
    breadcrumbParts.push(selectedSub ?? activeCategoryConfig.allLabel);
  } else {
    breadcrumbParts.push('All events');
  }
  if (timeFilter !== 'ALL') {
    breadcrumbParts.push(activeTimeLabel);
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-clip">

      {/* Header Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto text-center"
        >
          <span className="text-primary font-bold text-xs uppercase tracking-widest mb-2 block">
            Gather · Fellowship · Serve
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight mb-3">
            Ministry & Partner Events
          </h1>
          <p className="text-muted-foreground text-base">
            Explore our JET ministry gatherings and partner conferences. Join us to grow, worship, and build kingdom connections.
          </p>
        </motion.div>
      </div>

      {/* Two-Button Category Dropdowns & Time Switch */}
      <div className="sticky top-[56px] z-20 bg-background/90 backdrop-blur-md border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 space-y-3">

          {/* Controls Row */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            {/* Two Separate Category Buttons (side by side on mobile & desktop) */}
            <div
              ref={menusRef}
              className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3"
            >
              {MINISTRY_CATEGORIES.map((cat, idx) => {
                const isOpen = openMenu === cat.label;
                const ownsSelection = selectedMain === cat.label;
                const buttonLabel =
                  ownsSelection && selectedSub
                    ? `${cat.label} · ${selectedSub}`
                    : cat.label;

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
                          ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                          : isOpen
                            ? 'bg-card text-foreground border-primary ring-2 ring-primary/20'
                            : 'bg-card border-border text-foreground hover:bg-muted/60'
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
                          idx === 0 ? 'left-0' : 'right-0 md:left-0 md:right-auto'
                        }`}
                      >
                        {/* All-of-category row */}
                        <button
                          type="button"
                          role="option"
                          aria-selected={ownsSelection && selectedSub === null}
                          onClick={() => handleSelectCategory(cat.label, null)}
                          className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            ownsSelection && selectedSub === null
                              ? 'bg-primary text-primary-foreground font-semibold'
                              : 'text-foreground hover:bg-muted/60'
                          }`}
                        >
                          <span>{cat.allLabel}</span>
                          {ownsSelection && selectedSub === null && (
                            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                        </button>

                        {/* Thin divider under first row */}
                        <div className="my-1 border-b border-border/60" role="separator" />

                        {/* Subcategory rows */}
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
                                  ? 'bg-primary text-primary-foreground font-semibold'
                                  : 'text-foreground hover:bg-muted/60'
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

            {/* Time Switch: Full width row below buttons on mobile, right end of same row on desktop */}
            <div
              role="group"
              aria-label="Filter events by time"
              className="w-full grid grid-cols-3 md:w-auto md:ml-auto md:inline-flex items-center p-1 rounded-xl bg-card border border-border gap-1"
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
                        ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Selection Summary Line */}
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
            <p>
              <span className="font-semibold text-foreground/80">Showing:</span>{' '}
              <span>{breadcrumbParts.join(' > ')}</span>
            </p>
            {!loading && (
              <span className="text-[11px] text-muted-foreground/80 shrink-0 ml-2">
                {filtered.length} {filtered.length === 1 ? 'event' : 'events'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Events Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {error && (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-destructive text-sm mb-6 flex justify-between items-center">
            <span>{error}</span>
            <button onClick={load} className="underline text-xs cursor-pointer">Retry</button>
          </div>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState onReset={handleResetAll} />
        ) : (
          <div>
            {featuredHero && isViewingAllDefault && (
              <FeaturedHeroEvent event={featuredHero} onOpenReminder={setReminderEvent} />
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((evt, idx) => (
                <EventCard
                  key={evt.id}
                  event={evt}
                  index={idx}
                  onOpenReminder={setReminderEvent}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <EventReminderModal
        event={reminderEvent}
        onClose={() => setReminderEvent(null)}
      />
    </div>
  );
}
