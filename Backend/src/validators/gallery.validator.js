const {
  VALID_MAIN_CATEGORIES,
  getGallerySubcategoriesForMain,
  isValidGalleryCategoryPair,
} = require("../constants/ministryCategories");

const validateCategoryFields = (req, res, { requireCategory = false } = {}) => {
  if (req.body.category !== undefined) {
    if (req.body.category === "" || req.body.category === null) {
      req.body.category = undefined;
    } else if (typeof req.body.category !== "string") {
      res.status(400).json({ error: "Category must be text." });
      return false;
    } else {
      req.body.category = req.body.category.trim();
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

  const category = req.body.category;
  const subcategory = req.body.subcategory ?? null;

  if (requireCategory && !category) {
    req.body.category = VALID_MAIN_CATEGORIES[0];
  }

  const resolvedCategory = req.body.category;
  if (resolvedCategory !== undefined && !VALID_MAIN_CATEGORIES.includes(resolvedCategory)) {
    res.status(400).json({
      error: `Invalid category. Must be one of: ${VALID_MAIN_CATEGORIES.join(", ")}.`,
    });
    return false;
  }

  if (subcategory !== null) {
    if (!resolvedCategory) {
      res.status(400).json({
        error: "Main category is required when specifying a subcategory.",
      });
      return false;
    }
    if (!isValidGalleryCategoryPair(resolvedCategory, subcategory)) {
      const allowed = getGallerySubcategoriesForMain(resolvedCategory).join(", ");
      res.status(400).json({
        error: `Invalid subcategory for ${resolvedCategory}. Allowed: ${allowed}.`,
      });
      return false;
    }
  }

  return true;
};

const validatePhotoCreate = (req, res, next) => {
  const { title, alt } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: "An image file is required." });
  }

  if (!title || typeof title !== "string" || title.trim().length < 2) {
    return res.status(400).json({ error: "Title is required and must be at least 2 characters." });
  }

  if (!alt || typeof alt !== "string" || alt.trim().length < 2) {
    return res.status(400).json({ error: "Alt text is required and must be at least 2 characters." });
  }

  if (!validateCategoryFields(req, res, { requireCategory: true })) return;

  next();
};

const validatePhotoUpdate = (req, res, next) => {
  const { title, alt } = req.body;

  if (title !== undefined && (typeof title !== "string" || title.trim().length < 2)) {
    return res.status(400).json({ error: "Title must be at least 2 characters." });
  }

  if (alt !== undefined && (typeof alt !== "string" || alt.trim().length < 2)) {
    return res.status(400).json({ error: "Alt text must be at least 2 characters." });
  }

  if (!validateCategoryFields(req, res)) return;

  next();
};

module.exports = { validatePhotoCreate, validatePhotoUpdate };
