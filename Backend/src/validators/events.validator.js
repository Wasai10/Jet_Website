/**
 * Validator module for event endpoints.
 */

const {
  VALID_MAIN_CATEGORIES,
  getSubcategoriesForMain,
  isValidCategoryPair,
  getRecurringSchedule,
} = require("../constants/ministryCategories");

const VALID_TYPES = [
  "UPCOMING", "PAST", "HOME_FELLOWSHIP",
  "WORSHIP", "CONFERENCE", "OUTREACH", "YOUTH", "PRAYER", "SPECIAL",
];

const validateCategoryFields = (req, res) => {
  if (req.body.mainCategory !== undefined) {
    if (req.body.mainCategory === "" || req.body.mainCategory === null) {
      req.body.mainCategory = null;
    } else if (typeof req.body.mainCategory !== "string") {
      res.status(400).json({ error: "Main category must be text." });
      return false;
    } else {
      req.body.mainCategory = req.body.mainCategory.trim();
    }
  }

  if (req.body.subcategory !== undefined) {
    if (req.body.subcategory === "" || req.body.subcategory === null) {
      req.body.subcategory = null;
    } else if (typeof req.body.subcategory !== "string") {
      res.status(400).json({ error: "Subcategory must be text." });
      return false;
    } else {
      req.body.subcategory = req.body.subcategory.trim();
    }
  }

  const mainCat = req.body.mainCategory ?? null;
  const subCat = req.body.subcategory ?? null;

  if (mainCat !== null && !VALID_MAIN_CATEGORIES.includes(mainCat)) {
    res.status(400).json({
      error: `Invalid main category. Must be one of: ${VALID_MAIN_CATEGORIES.join(", ")}.`,
    });
    return false;
  }

  if (subCat !== null && !isValidCategoryPair(mainCat, subCat)) {
    const allowed = mainCat ? getSubcategoriesForMain(mainCat).join(", ") : "none without main category";
    res.status(400).json({
      error: `Invalid subcategory for ${mainCat || "empty main category"}. Allowed: ${allowed}.`,
    });
    return false;
  }

  return true;
};

const validateMeetingLink = (req, res) => {
  if (req.body.meetingLink === undefined) return true;
  if (req.body.meetingLink === "" || req.body.meetingLink === null) {
    req.body.meetingLink = null;
    return true;
  }
  if (typeof req.body.meetingLink !== "string") {
    res.status(400).json({ error: "Meeting link must be text." });
    return false;
  }
  const trimmed = req.body.meetingLink.trim();
  if (!/^https?:\/\/\S+$/i.test(trimmed)) {
    res.status(400).json({ error: "Meeting link must be a valid URL starting with http:// or https://." });
    return false;
  }
  req.body.meetingLink = trimmed;
  return true;
};

const validateEventCreate = (req, res, next) => {
  const { title, description, location, date, type } = req.body;

  if (!title || typeof title !== "string" || title.trim().length < 3) {
    return res.status(400).json({
      error: "Title is required and must be at least 3 characters long.",
    });
  }

  if (!description || typeof description !== "string" || description.trim().length < 10) {
    return res.status(400).json({
      error: "Description is required and must be at least 10 characters long.",
    });
  }

  if (!location || typeof location !== "string" || location.trim().length < 3) {
    return res.status(400).json({
      error: "Location is required and must be at least 3 characters long.",
    });
  }

  if (!validateCategoryFields(req, res)) return;
  if (!validateMeetingLink(req, res)) return;

  const isRecurring = Boolean(getRecurringSchedule(req.body.subcategory));
  if (isRecurring) {
    if (!date || isNaN(Date.parse(date))) {
      req.body.date = new Date().toISOString();
    }
    req.body.endDate = null;
  } else if (!date || isNaN(Date.parse(date))) {
    return res.status(400).json({
      error: "A valid date is required (e.g. YYYY-MM-DD or ISO string).",
    });
  }

  if (type !== undefined && !VALID_TYPES.includes(type)) {
    return res.status(400).json({
      error: `Invalid type. Must be one of: ${VALID_TYPES.join(", ")}.`,
    });
  }

  next();
};

const validateEventUpdate = (req, res, next) => {
  const { title, description, location, date, type } = req.body;

  if (title !== undefined && (typeof title !== "string" || title.trim().length < 3)) {
    return res.status(400).json({
      error: "Title must be at least 3 characters long.",
    });
  }

  if (description !== undefined && (typeof description !== "string" || description.trim().length < 10)) {
    return res.status(400).json({
      error: "Description must be at least 10 characters long.",
    });
  }

  if (location !== undefined && (typeof location !== "string" || location.trim().length < 3)) {
    return res.status(400).json({
      error: "Location must be at least 3 characters long.",
    });
  }

  if (!validateCategoryFields(req, res)) return;
  if (!validateMeetingLink(req, res)) return;

  const isRecurring = Boolean(getRecurringSchedule(req.body.subcategory));
  if (isRecurring) {
    if (date !== undefined && (!date || isNaN(Date.parse(date)))) {
      req.body.date = new Date().toISOString();
    }
    req.body.endDate = null;
  } else if (date !== undefined && isNaN(Date.parse(date))) {
    return res.status(400).json({
      error: "Please provide a valid date.",
    });
  }

  if (type !== undefined && !VALID_TYPES.includes(type)) {
    return res.status(400).json({
      error: `Invalid type. Must be one of: ${VALID_TYPES.join(", ")}.`,
    });
  }

  next();
};

const validateEventRsvp = (req, res, next) => {
  const { fullName, email, phone, guests, notes } = req.body;
  if (!fullName || typeof fullName !== "string" || fullName.trim().length < 2) {
    return res.status(400).json({ error: "Please enter your full name." });
  }
  if (!email || typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  if (phone !== undefined && typeof phone !== "string") {
    return res.status(400).json({ error: "Phone number must be text." });
  }
  if (guests !== undefined && (!Number.isInteger(guests) || guests < 1 || guests > 20)) {
    return res.status(400).json({ error: "Guests must be a whole number between 1 and 20." });
  }
  if (notes !== undefined && (typeof notes !== "string" || notes.length > 1000)) {
    return res.status(400).json({ error: "Notes must be under 1,000 characters." });
  }
  next();
};

const validateEventReminder = (req, res, next) => {
  const { fullName, email } = req.body;
  if (fullName !== undefined && fullName !== null && typeof fullName !== "string") {
    return res.status(400).json({ error: "Name must be text." });
  }
  if (!email || typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  req.body.email = email.trim().toLowerCase();
  if (typeof fullName === "string") {
    req.body.fullName = fullName.trim() || null;
  }
  next();
};

module.exports = {
  validateEventCreate,
  validateEventUpdate,
  validateEventRsvp,
  validateEventReminder,
};
