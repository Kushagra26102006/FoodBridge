const Claim = require('../models/Claim');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const { haversineDistance } = require('../utils/helpers');
const { emitDonationClaimed, emitStatusUpdate } = require('../utils/matchingEngine');
const { sendBookingConfirmationEmail } = require('../utils/emailService');

// @desc    Claim a donation
// @route   POST /api/claims
exports.claimDonation = async (req, res) => {
  try {
    const { donationId, estimatedPickupTime, volunteerNotes } = req.body;

    // Verify role: only volunteers and NGOs can claim
    if (req.user.role !== 'volunteer' && req.user.role !== 'ngo') {
      return res.status(403).json({
        success: false,
        message: 'Only registered Volunteers and NGOs can claim food donations for rescue/distribution'
      });
    }

    // Check if account is locked due to unpaid fine
    if (req.user.isLocked) {
      return res.status(403).json({
        success: false,
        message: `Account is temporarily locked: ${req.user.lockReason || 'Please pay the pending fine to resume booking/claiming food'}.`,
        isLocked: true,
        fineAmount: req.user.fineAmount || 150
      });
    }

    const donation = await Donation.findById(donationId).populate('donor', 'name email role organization address');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    if (donation.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: 'This donation is no longer available'
      });
    }

    if (donation.donor._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot claim your own donation'
      });
    }

    // Check if already expired
    if (new Date(donation.expiresAt) < new Date()) {
      donation.status = 'expired';
      await donation.save();
      return res.status(400).json({
        success: false,
        message: 'This donation has expired'
      });
    }

    // Calculate distance
    let distanceKm = 0;
    if (req.user.location && req.user.location.coordinates[0] !== 0) {
      distanceKm = haversineDistance(
        [req.user.location.coordinates[1], req.user.location.coordinates[0]],
        [donation.location.coordinates[1], donation.location.coordinates[0]]
      );
    }

    // Create claim
    const claim = await Claim.create({
      donation: donationId,
      claimedBy: req.user._id,
      donor: donation.donor._id,
      estimatedPickupTime: estimatedPickupTime || new Date(Date.now() + 60 * 60 * 1000),
      volunteerNotes: volunteerNotes || '',
      distanceKm: Math.round(distanceKm * 100) / 100
    });

    // Update donation status
    donation.status = 'claimed';
    donation.claimedBy = req.user._id;
    donation.claimedAt = new Date();
    await donation.save();

    // Trigger non-blocking Booking Confirmation Email to Donor (Resend API)
    try {
      sendBookingConfirmationEmail({
        donorEmail: donation.donor.email,
        donorName: donation.donor.name || donation.donor.organization || 'Food Donor',
        foodTitle: donation.title,
        servings: donation.servings,
        foodType: donation.foodType,
        ngoName: req.user.name || req.user.organization || 'Registered Community Organization',
        bookingDate: new Date(),
        estimatedPickupTime: claim.estimatedPickupTime,
        pickupAddress: donation.pickupAddress,
        volunteerNotes: volunteerNotes || ''
      }).catch(err => console.error('⚠️ Async email error:', err.message));
    } catch (emailErr) {
      console.error('⚠️ Failed to dispatch booking email:', emailErr.message);
    }

    // Notify donor
    await Notification.create({
      recipient: donation.donor._id,
      type: 'donation_claimed',
      title: '🎉 Your donation has been claimed!',
      message: `${req.user.name} (${req.user.role}) has claimed "${donation.title}"`,
      relatedDonation: donation._id,
      priority: 'high'
    });

    // Emit real-time events
    emitDonationClaimed(donation, {
      _id: req.user._id,
      name: req.user.name,
      role: req.user.role
    });

    await claim.populate([
      { path: 'donation', select: 'title servings foodType pickupAddress' },
      { path: 'claimedBy', select: 'name email role' },
      { path: 'donor', select: 'name email' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Donation claimed successfully! Please arrange pickup.',
      data: { claim, donation }
    });
  } catch (error) {
    console.error('Claim error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user's claimed donations
// @route   GET /api/claims/my
exports.getMyClaims = async (req, res) => {
  try {
    const claims = await Claim.find({ claimedBy: req.user._id })
      .populate({
        path: 'donation',
        populate: { path: 'donor', select: 'name email phone role organization address' }
      })
      .sort({ createdAt: -1 });

    const donations = claims
      .filter(c => c.donation)
      .map(c => ({
        ...c.donation.toObject(),
        claimDetails: {
          claimId: c._id,
          status: c.status,
          claimedAt: c.claimedAt,
          estimatedPickupTime: c.estimatedPickupTime,
          volunteerNotes: c.volunteerNotes,
          distanceKm: c.distanceKm
        }
      }));

    res.status(200).json({
      success: true,
      data: { donations, count: donations.length }
    });
  } catch (error) {
    console.error('Get my claims error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update claim status (picked_up, delivered, cancelled)
// @route   PUT /api/claims/:id/status
exports.updateClaimStatus = async (req, res) => {
  try {
    const { status, completionNotes } = req.body;
    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found'
      });
    }

    if (claim.claimedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this claim'
      });
    }

    claim.status = status;
    if (status === 'picked_up') claim.pickedUpAt = new Date();
    if (status === 'delivered') {
      claim.deliveredAt = new Date();
      if (completionNotes) claim.completionNotes = completionNotes;
    }

    await claim.save();

    // Also update donation status
    const donation = await Donation.findById(claim.donation);
    if (donation) {
      donation.status = status;
      await donation.save();
      emitStatusUpdate(donation, status);
    }

    res.status(200).json({
      success: true,
      message: `Claim status updated to ${status}`,
      data: { claim }
    });
  } catch (error) {
    console.error('Update claim status error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get claim by ID
// @route   GET /api/claims/:id
exports.getClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id)
      .populate('donation')
      .populate('claimedBy', 'name role organization phone email')
      .populate('donor', 'name role organization phone email');

    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    res.status(200).json({ success: true, data: { claim } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
