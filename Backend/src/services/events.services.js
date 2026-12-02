const eventRepository = require("../repository/events.repository");
const {
  getRecurringSchedule,
  isEventUpcoming,
} = require("../constants/ministryCategories");

const deriveEventType = (event) => {
  return isEventUpcoming(event) ? "UPCOMING" : "PAST";
};

const deriveOwnership = (mainCategory, fallbackOwnership) => {
  if (mainCategory === "JET EVENTS") return "JET";
  if (mainCategory === "PARTNERSHIPS") return "PARTNERSHIP";
  return fallbackOwnership ?? "PARTNERSHIP";
};

/**
 * Get all events (supports optional mainCategory, subcategory, and date-based time filter).
 */
const getAllEvents = async (filters = {}) => {
  const events = await eventRepository.findAll({
    mainCategory: filters.mainCategory || undefined,
    subcategory: filters.subcategory || undefined,
  });

  const time = typeof filters.time === "string" ? filters.time.toUpperCase() : "ALL";
  if (time === "UPCOMING") {
    return events
      .filter((e) => isEventUpcoming(e))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }
  if (time === "PAST") {
    return events
      .filter((e) => !isEventUpcoming(e))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
  return events;
};

/**
 * Get a specific event by ID.
 */
const getEventById = async (id) => {
  const event = await eventRepository.findById(id);
  if (!event) {
    throw new Error("Event not found.");
  }
  return event;
};

/**
 * Create a new event.
 */
const createEvent = async (eventData) => {
  const recurring = getRecurringSchedule(eventData.subcategory);
  const isRecurring = Boolean(recurring);
  const normalizedDate = eventData.date || new Date().toISOString();
  const normalizedEndDate = isRecurring ? null : (eventData.endDate || null);
  const normalizedMeetingLink =
    eventData.meetingLink !== undefined
      ? eventData.meetingLink
      : (recurring?.defaultMeetingLink ?? null);

  const normalized = {
    ...eventData,
    date: normalizedDate,
    endDate: normalizedEndDate,
    meetingLink: normalizedMeetingLink,
    type: deriveEventType({
      date: normalizedDate,
      endDate: normalizedEndDate,
      subcategory: eventData.subcategory,
    }),
    ownership: deriveOwnership(eventData.mainCategory, eventData.ownership),
  };
  return await eventRepository.create(normalized);
};

/**
 * Update an existing event.
 */
const updateEvent = async (id, eventData) => {
  const existing = await getEventById(id);
  const nextSubcategory =
    eventData.subcategory !== undefined ? eventData.subcategory : existing.subcategory;
  const recurring = getRecurringSchedule(nextSubcategory);
  const isRecurring = Boolean(recurring);
  const nextDate = eventData.date !== undefined ? eventData.date : existing.date;
  const nextEndDate = isRecurring
    ? null
    : eventData.endDate !== undefined
      ? eventData.endDate
      : existing.endDate;
  const nextMainCategory =
    eventData.mainCategory !== undefined ? eventData.mainCategory : existing.mainCategory;
  const nextMeetingLink =
    eventData.meetingLink !== undefined
      ? eventData.meetingLink
      : (existing.meetingLink ?? recurring?.defaultMeetingLink ?? null);

  const normalized = {
    ...eventData,
    date: nextDate,
    endDate: nextEndDate,
    meetingLink: nextMeetingLink,
    type: deriveEventType({
      date: nextDate,
      endDate: nextEndDate,
      subcategory: nextSubcategory,
    }),
    ownership: deriveOwnership(nextMainCategory, eventData.ownership ?? existing.ownership),
  };
  return await eventRepository.update(id, normalized);
};

/**
 * Delete an event.
 */
const deleteEvent = async (id) => {
  // Check if event exists first
  await getEventById(id);
  return await eventRepository.remove(id);
};

const rsvpToEvent = async (eventId, data) => {
  const event = await getEventById(eventId);
  if (!isEventUpcoming(event)) throw new Error("RSVPs are closed for past events.");
  try {
    return await eventRepository.createRsvp(eventId, data);
  } catch (error) {
    if (error.code === "P2002") throw new Error("You have already RSVP'd for this event with this email address.");
    throw error;
  }
};

const getEventRsvps = async (eventId) => {
  await getEventById(eventId);
  return eventRepository.findRsvpsByEventId(eventId);
};

const getAllRsvps = async () => {
  return eventRepository.findAllRsvps();
};

const subscribeReminder = async (eventId, data) => {
  await getEventById(eventId);
  return eventRepository.createReminder(eventId, data);
};

const getEventReminders = async (eventId) => {
  await getEventById(eventId);
  return eventRepository.findRemindersByEventId(eventId);
};

module.exports = {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  rsvpToEvent,
  getEventRsvps,
  getAllRsvps,
  subscribeReminder,
  getEventReminders,
};
