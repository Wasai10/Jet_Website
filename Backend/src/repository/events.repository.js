const prisma = require("../configs/db");

/**
 * Find all events (with optional category/subcategory filtering).
 */
const findAll = async (filters = {}) => {
  const where = {};
  if (filters.mainCategory) where.mainCategory = filters.mainCategory;
  if (filters.subcategory) where.subcategory = filters.subcategory;

  return await prisma.event.findMany({
    where: Object.keys(where).length ? where : undefined,
    orderBy: {
      date: "asc",
    },
  });
};

/**
 * Find event by ID.
 */
const findById = async (id) => {
  return await prisma.event.findUnique({
    where: { id },
  });
};

/**
 * Create a new event.
 */
const create = async (eventData) => {
  return await prisma.event.create({
    data: {
      title: eventData.title,
      description: eventData.description,
      location: eventData.location,
      date: new Date(eventData.date),
      endDate: eventData.endDate ? new Date(eventData.endDate) : null,
      time: eventData.time,
      tag: eventData.tag,
      color: eventData.color,
      featured: eventData.featured ?? false,
      coverImage: eventData.coverImage,
      images: eventData.images,
      type: eventData.type ?? "UPCOMING",
      ownership: eventData.ownership ?? "PARTNERSHIP",
      mainCategory: eventData.mainCategory ?? null,
      subcategory: eventData.subcategory ?? null,
      meetingLink: eventData.meetingLink ?? null,
    },
  });
};

/**
 * Update an existing event.
 */
const update = async (id, eventData) => {
  const updateData = {};
  const allowedFields = [
    "title",
    "description",
    "location",
    "time",
    "tag",
    "color",
    "featured",
    "coverImage",
    "images",
    "type",
    "ownership",
    "mainCategory",
    "subcategory",
    "meetingLink",
  ];

  for (const field of allowedFields) {
    if (eventData[field] !== undefined) {
      updateData[field] = eventData[field];
    }
  }

  if (eventData.date !== undefined) {
    updateData.date = new Date(eventData.date);
  }
  if (eventData.endDate !== undefined) {
    updateData.endDate = eventData.endDate ? new Date(eventData.endDate) : null;
  }

  return await prisma.event.update({
    where: { id },
    data: updateData,
  });
};

/**
 * Delete an event.
 */
const remove = async (id) => {
  return await prisma.event.delete({
    where: { id },
  });
};

const createRsvp = async (eventId, data) => {
  return prisma.eventRsvp.create({ data: { eventId, ...data } });
};

const findRsvpsByEventId = async (eventId) => {
  return prisma.eventRsvp.findMany({ where: { eventId }, orderBy: { createdAt: "desc" } });
};

const findAllRsvps = async () => {
  return prisma.eventRsvp.findMany({
    include: {
      event: {
        select: {
          id: true,
          title: true,
          date: true,
          location: true,
          type: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

const createReminder = async (eventId, data) => {
  return prisma.eventReminder.upsert({
    where: {
      eventId_email: {
        eventId,
        email: data.email,
      },
    },
    update: {
      fullName: data.fullName ?? undefined,
    },
    create: {
      eventId,
      fullName: data.fullName ?? null,
      email: data.email,
    },
  });
};

const findRemindersByEventId = async (eventId) => {
  return prisma.eventReminder.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" },
  });
};

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
  createRsvp,
  findRsvpsByEventId,
  findAllRsvps,
  createReminder,
  findRemindersByEventId,
};
