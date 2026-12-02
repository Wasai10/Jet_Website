const newsletterRepository = require("../repository/newsletter.repository");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribe = async (req, res) => {
  try {
    const rawEmail = req.body?.email;
    if (!rawEmail || typeof rawEmail !== "string") {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }

    const email = rawEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    const existing = await newsletterRepository.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "This email is already subscribed to our newsletter." });
    }

    const subscriber = await newsletterRepository.create(email);
    return res.status(201).json({
      message: "Thank you for subscribing to our newsletter!",
      subscriber,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      return res.status(409).json({ error: "This email is already subscribed to our newsletter." });
    }
    return res.status(500).json({ error: error.message || "Failed to subscribe. Please try again." });
  }
};

const getSubscribers = async (_req, res) => {
  try {
    const subscribers = await newsletterRepository.findAll();
    return res.status(200).json({ subscribers });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to fetch subscribers." });
  }
};

module.exports = { subscribe, getSubscribers };
