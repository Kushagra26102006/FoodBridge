const express = require('express');
const router = express.Router();
const {
  createDonation,
  getDonations,
  getDonation,
  getMyDonations,
  getMyClaims,
  updateDonationStatus,
  getNearbyDonations,
  getMapMarkers
} = require('../controllers/donationController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/map/markers', getMapMarkers);
router.get('/nearby', protect, getNearbyDonations);
router.get('/my/list', protect, getMyDonations);
router.get('/my/claims', protect, getMyClaims);
router.get('/', getDonations);
router.get('/:id', getDonation);
router.post('/', protect, upload.array('images', 3), createDonation);
router.put('/:id/status', protect, updateDonationStatus);

module.exports = router;