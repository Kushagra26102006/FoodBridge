const Feedback = require('../models/Feedback');
const Donation = require('../models/Donation');
const User = require('../models/User');
const Fine = require('../models/Fine');
const Notification = require('../models/Notification');

// Helper: Check and impose fine based on complaint thresholds
const checkAndApplyPenalties = async (revieweeId, revieweeRole) => {
  try {
    const user = await User.findById(revieweeId);
    if (!user || user.isLocked) return;

    if (revieweeRole === 'ngo' || revieweeRole === 'volunteer') {
      // NGO Rule: 2 no-show complaints across any bookings
      const noShowCount = await Feedback.countDocuments({
        reviewee: revieweeId,
        isComplaint: true,
        complaintType: 'no_show'
      });

      user.noShowComplaintsCount = noShowCount;
      if (noShowCount >= 2) {
        user.isLocked = true;
        user.hasPendingFine = true;
        user.fineAmount = 150;
        user.lockReason = `Account locked: Accumulated ${noShowCount} no-show complaints. Pay ₹150 fine to unlock booking.`;

        await Fine.create({
          user: revieweeId,
          role: revieweeRole,
          amount: 150,
          reason: 'Accumulated 2 no-show complaints from donors',
          complaintCount: noShowCount,
          status: 'pending'
        });

        await Notification.create({
          recipient: revieweeId,
          type: 'fine_alert',
          title: '⚠️ Account Locked: Fine Imposed (₹150)',
          message: 'Your account has been locked due to 2 no-show reports. Please pay the ₹150 penalty on your dashboard to unlock food booking.',
          priority: 'high'
        });
      }
      await user.save();
    } else if (revieweeRole === 'restaurant' || revieweeRole === 'donor') {
      // Hotel/Donor Rule: MORE THAN 2 different NGOs complain about food quality (>= 3 distinct NGOs)
      const badQualityFeedbacks = await Feedback.find({
        reviewee: revieweeId,
        isComplaint: true,
        complaintType: 'bad_food_quality'
      }).select('reviewer');

      const distinctReviewerIds = new Set(badQualityFeedbacks.map(f => f.reviewer.toString()));
      const distinctCount = distinctReviewerIds.size;

      user.badQualityComplaintsCount = distinctCount;
      if (distinctCount > 2) {
        user.isLocked = true;
        user.hasPendingFine = true;
        user.fineAmount = 150;
        user.lockReason = `Account locked: Reported for bad food quality by ${distinctCount} different NGOs. Pay ₹150 fine to unlock food donations.`;

        await Fine.create({
          user: revieweeId,
          role: revieweeRole,
          amount: 150,
          reason: 'Reported for bad food quality by more than 2 distinct NGOs',
          complaintCount: distinctCount,
          status: 'pending'
        });

        await Notification.create({
          recipient: revieweeId,
          type: 'fine_alert',
          title: '⚠️ Account Locked: Fine Imposed (₹150)',
          message: 'Your account has been locked due to bad food quality reports from >2 NGOs. Please pay the ₹150 penalty on your dashboard to resume food listing.',
          priority: 'high'
        });
      }
      await user.save();
    }
  } catch (err) {
    console.error('Error checking penalties:', err);
  }
};

// @desc    Submit feedback for a completed donation order
// @route   POST /api/feedback
exports.createFeedback = async (req, res) => {
  try {
    const { donationId, rating, comment, isComplaint } = req.body;
    const reviewerId = req.user._id;
    const reviewerRole = req.user.role;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid rating between 1 and 5 stars'
      });
    }

    const donation = await Donation.findById(donationId)
      .populate('donor', '_id name role')
      .populate('claimedBy', '_id name role');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation order not found'
      });
    }

    if (donation.status !== 'delivered' && donation.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Feedback can only be submitted after the food order is completed/delivered'
      });
    }

    // Determine reviewee
    let revieweeId;
    let revieweeRole;
    let complaintType = 'none';

    const isDonor = donation.donor && donation.donor._id.toString() === reviewerId.toString();
    const isClaimer = donation.claimedBy && donation.claimedBy._id.toString() === reviewerId.toString();

    if (!isDonor && !isClaimer) {
      return res.status(403).json({
        success: false,
        message: 'You are not a participant in this food donation order'
      });
    }

    if (isDonor) {
      revieweeId = donation.claimedBy._id;
      revieweeRole = donation.claimedBy.role;
      if (isComplaint) complaintType = 'no_show';
    } else {
      revieweeId = donation.donor._id;
      revieweeRole = donation.donor.role;
      if (isComplaint) complaintType = 'bad_food_quality';
    }

    // Check if already reviewed by this user
    const existingFeedback = await Feedback.findOne({
      donation: donationId,
      reviewer: reviewerId
    });

    if (existingFeedback) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted feedback for this completed order'
      });
    }

    // Create feedback
    const feedback = await Feedback.create({
      donation: donationId,
      reviewer: reviewerId,
      reviewee: revieweeId,
      rating: Number(rating),
      comment: comment || '',
      isComplaint: Boolean(isComplaint),
      complaintType,
      reviewerRole,
      revieweeRole
    });

    // Update reviewee average rating
    const allUserFeedbacks = await Feedback.find({ reviewee: revieweeId });
    const totalRating = allUserFeedbacks.reduce((acc, curr) => acc + curr.rating, 0);
    const avgRating = Math.round((totalRating / allUserFeedbacks.length) * 10) / 10;

    await User.findByIdAndUpdate(revieweeId, {
      averageRating: avgRating,
      rating: avgRating,
      ratingsCount: allUserFeedbacks.length
    });

    // Run automated fine/penalty evaluation
    await checkAndApplyPenalties(revieweeId, revieweeRole);

    await feedback.populate([
      { path: 'reviewer', select: 'name role organization avatar' },
      { path: 'reviewee', select: 'name role organization avatar' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully! Thank you for helping keep FoodBridge safe and reliable.',
      data: { feedback }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Feedback has already been submitted for this order'
      });
    }
    console.error('Create feedback error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get feedback for a specific user / profile
// @route   GET /api/feedback/user/:userId
exports.getFeedbackForUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const feedbacks = await Feedback.find({ reviewee: userId })
      .populate('reviewer', 'name role organization avatar')
      .populate('donation', 'title foodType createdAt')
      .sort({ createdAt: -1 });

    const totalRatings = feedbacks.reduce((acc, curr) => acc + curr.rating, 0);
    const averageRating = feedbacks.length > 0 ? Math.round((totalRatings / feedbacks.length) * 10) / 10 : 5.0;

    res.status(200).json({
      success: true,
      data: {
        feedbacks,
        count: feedbacks.length,
        averageRating,
        complaintsCount: feedbacks.filter(f => f.isComplaint).length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get feedback for a specific donation order
// @route   GET /api/feedback/donation/:donationId
exports.getFeedbackForDonation = async (req, res) => {
  try {
    const { donationId } = req.params;
    const feedbacks = await Feedback.find({ donation: donationId })
      .populate('reviewer', 'name role organization avatar')
      .populate('reviewee', 'name role organization avatar');

    res.status(200).json({
      success: true,
      data: { feedbacks }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
