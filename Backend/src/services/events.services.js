const eventRepository = require("../repository/events.repository");

const isEventUpcoming = (event) => {
  const raw = event.endDate || event.date;
  if (!raw) return false;
  const end = new Date(raw);
  if (Number.isNaN(end.getTime())) return false;
  end.setHours(23, 59, 59, 999);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return end >= todayStart;
};

const deriveEventType = (date, endDate) => {
  return isEventUpcoming({ date, endDate }) ? "UPCOMING" : "PAST";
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
  const normalized = {
    ...eventData,
    type: deriveEventType(eventData.date, eventData.endDate),
    ownership: deriveOwnership(eventData.mainCategory, eventData.ownership),
  };
  return await eventRepository.create(normalized);
};

/**
 * Update an existing event.
 */
const updateEvent = async (id, eventData) => {
  const existing = await getEventById(id);
  const nextDate = eventData.date !== undefined ? eventData.date : existing.date;
  const nextEndDate = eventData.endDate !== undefined ? eventData.endDate : existing.endDate;
  const nextMainCategory =
    eventData.mainCategory !== undefined ? eventData.mainCategory : existing.mainCategory;

  const normalized = {
    ...eventData,
    type: deriveEventType(nextDate, nextEndDate),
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

module.exports = {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  rsvpToEvent,
  getEventRsvps,
  getAllRsvps,
};
