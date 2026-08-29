const express = require('express');
const router = express.Router();
const { getSuggestions, getAnalytics, aiChat } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.post('/suggestions', protect, getSuggestions);
router.get('/analytics', protect, getAnalytics);
router.post('/chat', aiChat);

module.exports = router;