const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getFineStatus,
  createFineOrder,
  verifyFinePayment
} = require('../controllers/fineController');

router.get('/', protect, getFineStatus);
router.get('/status', protect, getFineStatus);
router.post('/pay', protect, createFineOrder);
router.post('/verify', protect, verifyFinePayment);

module.exports = router;
