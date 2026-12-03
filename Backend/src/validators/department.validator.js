const validateDepartmentCreate = (req, res, next) => {
  const { name, description, leaderId, order } = req.body;

  if (!name || typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({ error: "Name is required and must be at least 2 characters." });
  }

  if (description !== undefined && description !== null && typeof description !== "string") {
    return res.status(400).json({ error: "Description must be text." });
  }
  req.body.description = typeof description === "string" ? description.trim() : "";

  if (leaderId !== undefined && leaderId !== null) {
    if (typeof leaderId !== "string") {
      return res.status(400).json({ error: "Invalid leader ID." });
    }
    req.body.leaderId = leaderId.trim() || null;
  } else {
    req.body.leaderId = null;
  }

  if (order !== undefined && order !== null && order !== "") {
    const num = Number(order);
    if (!Number.isInteger(num) || num < 0 || isNaN(num)) {
      return res.status(400).json({ error: "Order must be a non-negative integer." });
    }
    req.body.order = num;
  }

  next();
};

const validateDepartmentUpdate = (req, res, next) => {
  const { name, description, leaderId, order } = req.body;

  if (name !== undefined && (typeof name !== "string" || name.trim().length < 2)) {
    return res.status(400).json({ error: "Name must be at least 2 characters." });
  }

  if (description !== undefined && description !== null && typeof description !== "string") {
    return res.status(400).json({ error: "Description must be text." });
  }
  if (typeof description === "string") {
    req.body.description = description.trim();
  }

  if (leaderId !== undefined) {
    if (leaderId !== null && typeof leaderId !== "string") {
      return res.status(400).json({ error: "Invalid leader ID." });
    }
    req.body.leaderId = typeof leaderId === "string" ? leaderId.trim() || null : null;
  }

  if (order !== undefined && order !== null && order !== "") {
    const num = Number(order);
    if (!Number.isInteger(num) || num < 0 || isNaN(num)) {
      return res.status(400).json({ error: "Order must be a non-negative integer." });
    }
    req.body.order = num;
  }

  next();
};

module.exports = { validateDepartmentCreate, validateDepartmentUpdate };
