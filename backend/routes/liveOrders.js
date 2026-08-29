const express = require('express');
const router = express.Router();
const { getLiveOrders } = require('../controllers/liveOrdersController');

router.get('/', getLiveOrders);

module.exports = router;
