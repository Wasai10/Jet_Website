import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Calendar, MapPin, Clock, ArrowRight, ChevronRight, CalendarX2, Video, Bell
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { eventsService } from '@/api/events.service'
import {
  eventUsesReminder,
  getEventMeetingLink,
  getNextMondayOccurrence,
  getRecurringSchedule,
  isEventUpcoming,
  isPausedEvent,
} from '@/constants/ministryCategories'
import { buildGoogleCalendarUrl } from '@/lib/eventReminders'

// ── Config ────────────────────────────────────────────────────────────────────

const TYPE_COLOR = {
  UPCOMING:        '#0096FF',
  PAST:            '#64748B',
  HOME_FELLOWSHIP: '#A855F7',
  WORSHIP:         '#F59E0B',
  CONFERENCE:      '#EC4899',
  OUTREACH:        '#14B8A6',
  YOUTH:           '#EF4444',
  PRAYER:          '#87CEEB',
  SPECIAL:         '#6366F1',
}

const FALLBACK_POSTERS = [
  'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80',
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseDateParts(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  return {
    day:   String(d.getDate()).padStart(2, '0'),
    month: d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase(),
    year:  String(d.getFullYear()),
  }
}

function getEffectiveDateParts(event) {
  const recurring = getRecurringSchedule(event)
  if (recurring?.isWeeklyMonday) {
    return parseDateParts(getNextMondayOccurrence())
  }
  return parseDateParts(event.date)
}

function getColor(event) {
  if (isPausedEvent(event)) return '#F59E0B'
  return event.color ?? TYPE_COLOR[event.type] ?? '#0096FF'
}

function getEventCover(event, index = 0) {
  return event.coverImage || event.images?.[0] || FALLBACK_POSTERS[index % FALLBACK_POSTERS.length]
}

function getDisplayTag(event) {
  if (event.subcategory) return event.subcategory
  if (event.tag && !/^https?:\/\//i.test(event.tag.trim())) return event.tag
  return event.mainCategory || event.type
}

// ── Skeletons ─────────────────────────────────────────────────────────────────

function SkeletonFeatured() {
  return (
    <div className="lg:col-span-5 bg-foreground/5 border border-foreground/10 rounded-2xl p-7 animate-pulse min-h-[380px]">
      <div className="flex items-center justify-between mb-6">
        <div className="h-5 w-20 bg-foreground/10 rounded-full" />
        <div className="h-4 w-10 bg-foreground/8 rounded-full" />
      </div>
      <div className="flex items-end gap-2 mb-5">
        <div className="h-16 w-14 bg-foreground/10 rounded-lg" />
        <div className="space-y-1 mb-1">
          <div className="h-3 w-8 bg-foreground/10 rounded-full" />
          <div className="h-3 w-10 bg-foreground/8 rounded-full" />
        </div>
      </div>
      <div className="space-y-2 mb-6">
        <div className="h-5 w-3/4 bg-foreground/10 rounded-full" />
        <div className="h-4 w-full bg-foreground/8 rounded-full" />
        <div className="h-4 w-5/6 bg-foreground/8 rounded-full" />
      </div>
      <div className="space-y-2">
        <div className="h-3 w-44 bg-foreground/8 rounded-full" />
        <div className="h-3 w-36 bg-foreground/8 rounded-full" />
      </div>
    </div>
  )
}

function SkeletonListCard() {
  return (
    <div className="relative flex items-start gap-5 bg-foreground/5 border border-foreground/10 rounded-xl p-5 animate-pulse">
      <div className="w-12 pl-3 space-y-1.5">
        <div className="h-7 w-7 bg-foreground/10 rounded" />
        <div className="h-2.5 w-6 bg-foreground/8 rounded-full" />
      </div>
      <div className="w-px self-stretch bg-foreground/5 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-1/3 bg-foreground/8 rounded-full" />
        <div className="h-4 w-2/3 bg-foreground/10 rounded-full" />
        <div className="h-3 w-1/2 bg-foreground/8 rounded-full" />
      </div>
      <div className="w-7 h-7 rounded-full bg-foreground/8 flex-shrink-0" />
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      className="col-span-12 flex flex-col items-center justify-center py-20 gap-6 text-center"
    >
      <div className="relative flex items-center justify-center">
        {[56, 92, 128].map((size, i) => (
          <motion.div
            key={size}
            className="absolute rounded-full border border-[#0096FF]"
            style={{ width: size, height: size, opacity: 0 }}
            animate={{ opacity: [0, 0.15, 0], scale: [0.88, 1.04, 1.04] }}
            transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.55, ease: 'easeOut' }}
          />
        ))}
        <div className="w-16 h-16 rounded-2xl bg-[#0096FF]/10 border border-[#0096FF]/20 flex items-center justify-center relative z-10">
          <CalendarX2 className="w-7 h-7 text-[#0096FF]" />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-foreground font-bold text-xl">No events scheduled yet</p>
        <p className="text-foreground/45 text-sm max-w-xs leading-relaxed">
          We're planning something meaningful. Come back soon — great things are on the way.
        </p>
      </div>

      <Link
        to="/events"
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold text-[#0096FF] border border-[#0096FF]/30 bg-[#0096FF]/8 hover:bg-[#0096FF] hover:text-white transition-all duration-300"
      >
        <Calendar className="w-4 h-4" />
        <span>Browse events page</span>
      </Link>
    </motion.div>
  )
}

// ── Main section ──────────────────────────────────────────────────────────────

export default function Events() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    eventsService
      .getAll()
      .then((data) => {
        const upcoming = [...data]
          .filter((e) => isEventUpcoming(e))
          .sort((a, b) => {
            const aTime = getRecurringSchedule(a)?.isWeeklyMonday
              ? getNextMondayOccurrence().getTime()
              : new Date(a.date).getTime()
            const bTime = getRecurringSchedule(b)?.isWeeklyMonday
              ? getNextMondayOccurrence().getTime()
              : new Date(b.date).getTime()
            return aTime - bTime
          })
        const past = [...data]
          .filter((e) => !isEventUpcoming(e))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        setEvents([...upcoming, ...past])
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false))
  }, [])

  const featured = events.find((e) => e.featured) ?? events[0]
  const rest = featured ? events.filter((e) => e !== featured).slice(0, 3) : []

  return (
    <section
      id="events"
      className="relative w-full py-12 sm:py-20 md:py-28 bg-background dark:bg-[#00111F] text-foreground overflow-hidden"
    >
      {/* Background glow blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-[radial-gradient(circle,rgba(0,150,255,0.06),transparent_60%)] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[radial-gradient(circle,rgba(135,206,235,0.05),transparent_60%)] pointer-events-none" />

      {/* Dot grid texture */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(100,100,100,0.3) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 md:px-8">

        {/* ── Section header ── */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.5 }}
          variants={{
            hidden:  { opacity: 0, y: -20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
          }}
          className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-14"
        >
          <div>
            <span className="text-[#0096FF] dark:text-[#87CEEB] text-xs font-semibold uppercase tracking-widest mb-3 block">
              What's Coming Up
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight leading-tight">
              Upcoming Events
            </h2>
          </div>

          <Link
            to="/events"
            className="flex items-center space-x-2 text-sm font-semibold text-[#0096FF] dark:text-[#87CEEB] hover:text-foreground transition-colors duration-300 group self-start md:self-auto"
          >
            <span>View all events</span>
            <ChevronRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </motion.div>

        {/* ── Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Loading state */}
          {loading && (
            <>
              <SkeletonFeatured />
              <div className="lg:col-span-7 flex flex-col gap-5">
                <SkeletonListCard />
                <SkeletonListCard />
                <SkeletonListCard />
              </div>
            </>
          )}

          {/* Empty state */}
          {!loading && events.length === 0 && <EmptyState />}

          {/* ── Featured event card (left) ── */}
          {!loading && featured && (() => {
            const color = getColor(featured)
            const cover = getEventCover(featured, 0)
            const recurring = getRecurringSchedule(featured)
            const paused = isPausedEvent(featured)
            const usesReminder = eventUsesReminder(featured)
            const meetingLink = getEventMeetingLink(featured)
            const upcoming = isEventUpcoming(featured)
            const { day, month, year } = getEffectiveDateParts(featured)

            return (
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="lg:col-span-5 relative bg-slate-900 border border-white/10 rounded-2xl overflow-hidden p-7 flex flex-col justify-between transition-all duration-300 hover:border-primary/40 hover:shadow-[0_12px_40px_rgba(0,150,255,0.14)] group min-h-[380px]"
              >
                {/* Background Cover Image + Readability Overlay */}
                <img
                  src={cover}
                  alt={featured.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/75 to-black/50" />

                {/* Top accent line */}
                <div
                  className="absolute top-0 left-0 right-0 h-0.5 opacity-80 z-10"
                  style={{ background: `linear-gradient(to right, ${color}, transparent)` }}
                />

                {/* Foreground Content */}
                <div className="relative z-10 flex flex-col justify-between h-full">
                  <div>
                    {/* Tag + year/schedule */}
                    <div className="flex items-center justify-between gap-2 mb-6">
                      <span
                        className="text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full border backdrop-blur-md"
                        style={{ color, backgroundColor: 'rgba(0,0,0,0.55)', borderColor: `${color}60` }}
                      >
                        {getDisplayTag(featured)}
                      </span>
                      <div className="flex items-center space-x-1.5 text-white/75 text-xs bg-black/45 px-2.5 py-1 rounded-full backdrop-blur-sm">
                        <Calendar className="w-3.5 h-3.5 text-[#0096FF]" />
                        <span>{paused ? '2027' : recurring?.isWeeklyMonday ? 'Every Monday' : year}</span>
                      </div>
                    </div>

                    {/* Date block */}
                    <div className="mb-5">
                      {paused ? (
                        <div className="flex items-end space-x-2.5">
                          <span className="text-5xl font-black text-white leading-none drop-shadow">2027</span>
                          <div className="flex flex-col mb-1">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                              Resumes Next Year
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-end space-x-2.5">
                          <span className="text-6xl font-black text-white leading-none drop-shadow">{day}</span>
                          <div className="flex flex-col mb-1">
                            <span className="text-sm font-bold leading-tight text-[#0096FF]">{month}</span>
                            <span className="text-white/70 text-xs leading-tight">{year}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Title + description */}
                    <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug mb-3 group-hover:text-[#87CEEB] transition-colors duration-300">
                      {featured.title}
                    </h3>
                    {featured.description && (
                      <p className="text-sm text-white/80 leading-relaxed line-clamp-3">
                        {featured.description}
                      </p>
                    )}
                  </div>

                  {/* Meta + CTA */}
                  <div className="mt-6 space-y-5">
                    <div className="space-y-2">
                      {paused ? (
                        <>
                          <div className="flex items-center space-x-2 text-amber-300 text-xs font-semibold">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>Resumes next year 2027</span>
                          </div>
                          <div className="flex items-center space-x-2 text-white/75 text-xs">
                            <Clock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                            <span>Time: To be communicated</span>
                          </div>
                          <div className="flex items-center space-x-2 text-white/75 text-xs">
                            <MapPin className="w-3.5 h-3.5 shrink-0 text-teal-400" />
                            <span>Venue: To be communicated</span>
                          </div>
                        </>
                      ) : (
                        <>
                          {featured.time && (
                            <div className="flex items-center space-x-2 text-white/85 text-xs">
                              <Clock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                              <span>{featured.time}</span>
                            </div>
                          )}
                          <div className="flex items-center space-x-2 text-white/85 text-xs">
                            <MapPin className="w-3.5 h-3.5 shrink-0 text-teal-400" />
                            <span>{featured.location}</span>
                          </div>
                        </>
                      )}
                    </div>

                    {!paused && (
                      usesReminder ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          {meetingLink && (
                            <a
                              href={meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0096FF] hover:bg-[#0080ee] text-white font-bold text-xs shadow-md transition-all"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Join Meeting</span>
                            </a>
                          )}
                          <a
                            href={buildGoogleCalendarUrl(featured)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm font-bold text-xs transition-all"
                          >
                            <Bell className="w-3.5 h-3.5" />
                            <span>Remind Me</span>
                          </a>
                        </div>
                      ) : (
                        <Link
                          to={upcoming ? `/events/${featured.id}/rsvp` : '/events'}
                          className="inline-flex items-center space-x-2.5 text-xs uppercase tracking-widest font-semibold text-[#87CEEB] hover:text-white transition-colors duration-300 group/btn w-fit"
                        >
                          <span>{upcoming ? 'Register Now' : 'Learn More'}</span>
                          <div className="w-7 h-7 rounded-full flex items-center justify-center bg-[#0096FF]/25 border border-[#0096FF]/50 transition-all duration-300 group-hover/btn:scale-110">
                            <ArrowRight className="w-3.5 h-3.5" />
                          </div>
                        </Link>
                      )
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })()}

          {/* ── List cards (right) ── */}
          {!loading && rest.length > 0 && (
            <div className="lg:col-span-7 flex flex-col gap-5">
              {rest.map((event, idx) => {
                const color = getColor(event)
                const cover = getEventCover(event, idx + 1)
                const paused = isPausedEvent(event)
                const upcoming = isEventUpcoming(event)
                const usesReminder = eventUsesReminder(event)
                const meetingLink = getEventMeetingLink(event)
                const { day, month } = getEffectiveDateParts(event)
                const isHovered = hovered === event.id

                const cardInner = (
                  <>
                    {/* Background Cover Image + Readability Overlay */}
                    <img
                      src={cover}
                      alt={event.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/80 to-black/60" />

                    {/* Left accent line */}
                    <div
                      className="absolute left-0 top-4 bottom-4 w-0.5 rounded-full opacity-80 z-10"
                      style={{ backgroundColor: color }}
                    />

                    {/* Date / Status block */}
                    <div className="relative z-10 flex-shrink-0 text-center w-14 pl-2">
                      {paused ? (
                        <>
                          <div className="text-lg font-black text-amber-400 leading-none">2027</div>
                          <div className="text-[9px] font-bold uppercase tracking-wider text-white/70 mt-1">
                            Resumes
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-2xl font-black text-white leading-none drop-shadow">{day}</div>
                          <div
                            className="text-[10px] font-bold uppercase tracking-widest mt-0.5"
                            style={{ color }}
                          >
                            {month}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Divider */}
                    <div className="relative z-10 w-px self-stretch bg-white/15 flex-shrink-0" />

                    {/* Content */}
                    <div className="relative z-10 flex-grow min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span
                          className="text-[9px] uppercase tracking-widest font-bold px-2.5 py-0.5 rounded-full border backdrop-blur-sm"
                          style={{
                            color,
                            borderColor: `${color}55`,
                            backgroundColor: 'rgba(0,0,0,0.5)',
                          }}
                        >
                          {paused ? 'Resumes Next Year 2027' : getDisplayTag(event)}
                        </span>
                        {paused ? (
                          <div className="flex items-center space-x-1 text-white/65 text-[10px] shrink-0">
                            <Clock className="w-3 h-3 text-amber-400" />
                            <span>To be communicated</span>
                          </div>
                        ) : (
                          event.time && (
                            <div className="flex items-center space-x-1 text-white/75 text-[10px] shrink-0">
                              <Clock className="w-3 h-3 text-amber-400" />
                              <span>{event.time}</span>
                            </div>
                          )
                        )}
                      </div>

                      <h4 className="text-[15px] sm:text-base font-bold text-white leading-snug mb-1.5 group-hover:text-[#87CEEB] transition-colors duration-300 truncate">
                        {event.title}
                      </h4>

                      {!paused && event.description && (
                        <p className="text-[12px] text-white/75 leading-relaxed line-clamp-2">
                          {event.description}
                        </p>
                      )}

                      {paused ? (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-white/75 text-[11px]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-teal-400 shrink-0" />
                            <span>Venue: To be communicated</span>
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-1.5 mt-2.5 text-white/80 text-[11px]">
                          <MapPin className="w-3 h-3 flex-shrink-0 text-teal-400" />
                          <span className="truncate">{event.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Right Arrow (hidden on static paused 2027 card) */}
                    {!paused && (
                      <div
                        className="relative z-10 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 group-hover:scale-110"
                        style={{
                          backgroundColor: isHovered ? color : 'rgba(0,0,0,0.45)',
                          borderColor: `${color}60`,
                          color: isHovered ? '#fff' : color,
                        }}
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </>
                )

                const baseCardClass =
                  'relative flex items-start space-x-4 sm:space-x-5 bg-slate-900 border border-white/10 rounded-xl overflow-hidden p-5 transition-all duration-300 group'

                if (paused) {
                  return (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, x: 30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: idx * 0.12, ease: 'easeOut' }}
                      className={`${baseCardClass} cursor-default`}
                    >
                      {cardInner}
                    </motion.div>
                  )
                }

                const targetHref = usesReminder && meetingLink
                  ? meetingLink
                  : upcoming
                    ? `/events/${event.id}/rsvp`
                    : '/events'

                if (usesReminder && meetingLink) {
                  return (
                    <motion.a
                      key={event.id}
                      href={targetHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ opacity: 0, x: 30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: idx * 0.12, ease: 'easeOut' }}
                      className={`${baseCardClass} hover:border-primary/40 hover:scale-[1.01] hover:shadow-[0_8px_24px_rgba(0,150,255,0.12)] cursor-pointer`}
                      onMouseEnter={() => setHovered(event.id)}
                      onMouseLeave={() => setHovered(null)}
                    >
                      {cardInner}
                    </motion.a>
                  )
                }

                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: idx * 0.12, ease: 'easeOut' }}
                    onMouseEnter={() => setHovered(event.id)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <Link
                      to={targetHref}
                      className={`${baseCardClass} hover:border-primary/40 hover:scale-[1.01] hover:shadow-[0_8px_24px_rgba(0,150,255,0.12)] cursor-pointer`}
                    >
                      {cardInner}
                    </Link>
                  </motion.div>
                )
              })}

              {/* "See more" nudge when there are more events than the 3 shown */}
              {events.length > 4 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 }}
                >
                  <Link
                    to="/events"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-foreground/10 text-foreground/45 hover:text-foreground hover:border-foreground/20 hover:bg-foreground/5 text-sm font-medium transition-all duration-200 group"
                  >
                    <span>+{events.length - 4} more events</span>
                    <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
