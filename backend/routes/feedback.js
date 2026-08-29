const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createFeedback,
  getFeedbackForUser,
  getFeedbackForDonation
} = require('../controllers/feedbackController');

router.post('/', protect, createFeedback);
router.get('/user/:userId', getFeedbackForUser);
router.get('/donation/:donationId', protect, getFeedbackForDonation);

module.exports = router;
