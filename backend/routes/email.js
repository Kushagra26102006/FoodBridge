const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { sendBookingConfirmationEmail } = require('../utils/emailService');

const handleSendBookingEmail = async (req, res) => {
  try {
    const { donorEmail, donorName, foodTitle, servings, foodType, ngoName, bookingDate, pickupDetails } = req.body;
    
    const result = await sendBookingConfirmationEmail({
      donorEmail,
      donorName,
      foodTitle,
      servings,
      foodType,
      ngoName,
      bookingDate,
      pickupAddress: pickupDetails
    });

    res.status(200).json({
      success: true,
      message: 'Booking email dispatched via Resend',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

router.post('/', protect, handleSendBookingEmail);
router.post('/send-booking-email', protect, handleSendBookingEmail);

module.exports = router;
