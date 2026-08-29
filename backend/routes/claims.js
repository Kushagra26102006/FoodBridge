const express = require('express');
const router = express.Router();
const { claimDonation, getClaim, updateClaimStatus } = require('../controllers/claimController');
const { protect } = require('../middleware/auth');

router.post('/', protect, claimDonation);
router.get('/:id', protect, getClaim);
router.put('/:id/status', protect, updateClaimStatus);

module.exports = router;