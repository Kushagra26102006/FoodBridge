const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getFrequentNGOs } = require('../controllers/frequentNGOController');

router.get('/', protect, getFrequentNGOs);

module.exports = router;
