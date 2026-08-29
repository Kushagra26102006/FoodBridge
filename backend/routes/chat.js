const express = require('express');
const router = express.Router();
const { handleChat } = require('../controllers/chatController');

// @route   POST /api/chat or POST /api/ai/chat
router.post('/', handleChat);
router.post('/chat', handleChat);

module.exports = router;
