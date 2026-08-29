const Donation = require('../models/Donation');
const User = require('../models/User');
const Claim = require('../models/Claim');

// @desc    Get platform statistics
// @route   GET /api/stats
exports.getStats = async (req, res) => {
  try {
    const [
      totalDonations,
      activeDonations,
      deliveredDonations,
      totalUsers,
      totalVolunteers,
      totalNGOs,
      mealsServedResult,
      recentDonations,
      topDonors,
      foodTypeStats
    ] = await Promise.all([
      Donation.countDocuments(),
      Donation.countDocuments({ status: 'available', expiresAt: { $gt: new Date() } }),
      Donation.countDocuments({ status: 'delivered' }),
      User.countDocuments(),
      User.countDocuments({ role: { $in: ['volunteer'] } }),
      User.countDocuments({ role: 'ngo' }),
      Donation.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$servings' } } }
      ]),
      Donation.find({ status: 'available', expiresAt: { $gt: new Date() } })
        .populate('donor', 'name role')
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title servings urgencyLevel foodType createdAt'),
      User.find({ totalDonations: { $gt: 0 } })
        .sort({ totalDonations: -1 })
        .limit(5)
        .select('name role totalDonations totalMealsServed'),
      Donation.aggregate([
        { $group: { _id: '$foodType', count: { $sum: 1 }, totalServings: { $sum: '$servings' } } },
        { $sort: { count: -1 } }
      ])
    ]);

    const totalMealsServed = mealsServedResult[0]?.total || 0;
    
    // Calculate food waste prevented (rough estimate: 0.5kg per serving)
    const foodWastePreventedKg = totalMealsServed * 0.5;
    
    // CO2 saved (roughly 2.5kg CO2 per kg of food waste prevented)
    const co2SavedKg = foodWastePreventedKg * 2.5;

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalDonations,
          activeDonations,
          deliveredDonations,
          totalMealsServed,
          totalUsers,
          totalVolunteers,
          totalNGOs,
          foodWastePreventedKg: Math.round(foodWastePreventedKg),
          co2SavedKg: Math.round(co2SavedKg)
        },
        recentDonations,
        topDonors,
        foodTypeStats
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user-specific stats
// @route   GET /api/stats/me
exports.getMyStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const [
      myDonationsCount,
      myClaimsCount,
      myDeliveredCount,
      myServingsResult
    ] = await Promise.all([
      Donation.countDocuments({ donor: userId }),
      Donation.countDocuments({ claimedBy: userId }),
      Donation.countDocuments({ donor: userId, status: 'delivered' }),
      Donation.aggregate([
        { $match: { donor: userId, status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$servings' } } }
      ])
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalDonations: myDonationsCount,
        totalClaims: myClaimsCount,
        totalDelivered: myDeliveredCount,
        totalMealsServed: myServingsResult[0]?.total || 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};