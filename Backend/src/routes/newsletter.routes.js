const express = require("express");
const newsletterController = require("../controllers/newsletter.controller");
const { authenticateJWT, requireAdmin } = require("../middlewares/auth.middleware");

const router = express.Router();

// Public route — subscribe to newsletter
router.post("/subscribe", newsletterController.subscribe);

// Admin-only route — fetch all subscribers
router.get("/subscribers", authenticateJWT, requireAdmin, newsletterController.getSubscribers);

module.exports = router;
