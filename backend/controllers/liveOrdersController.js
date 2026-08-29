const Donation = require('../models/Donation');
const Claim = require('../models/Claim');

// @desc    Get today's live ongoing & completed food orders for carousel
// @route   GET /api/live-orders
exports.getLiveOrders = async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Fetch claims/orders from today
    let claims = await Claim.find({
      createdAt: { $gte: startOfToday }
    })
      .populate('donation', 'title foodType servings quantity pickupAddress status createdAt images')
      .populate('donor', 'name organization role address')
      .populate('claimedBy', 'name organization role')
      .sort({ createdAt: -1 })
      .limit(15);

    // If today has few orders in development, include recent active orders so carousel is never blank
    if (claims.length < 4) {
      const recentClaims = await Claim.find()
        .populate('donation', 'title foodType servings quantity pickupAddress status createdAt images')
        .populate('donor', 'name organization role address')
        .populate('claimedBy', 'name organization role')
        .sort({ createdAt: -1 })
        .limit(10);
      claims = recentClaims;
    }

    const liveOrders = claims
      .filter(c => c.donation && c.donor && c.claimedBy)
      .map(c => {
        let statusLabel = 'Booked';
        if (c.status === 'picked_up' || c.donation.status === 'picked_up') {
          statusLabel = 'In Progress';
        } else if (c.status === 'delivered' || c.donation.status === 'delivered') {
          statusLabel = 'Completed';
        }

        return {
          id: c._id,
          donationId: c.donation._id,
          donorName: c.donor.organization || c.donor.name || 'Community Donor',
          donorRole: c.donor.role,
          receiverName: c.claimedBy.organization || c.claimedBy.name || 'Shelter Partner',
          receiverRole: c.claimedBy.role,
          foodTitle: c.donation.title,
          foodType: c.donation.foodType,
          servings: c.donation.servings,
          quantity: c.donation.quantity,
          bookingStatus: statusLabel,
          timestamp: c.createdAt,
          city: c.donation.pickupAddress?.city || 'Delhi',
          distanceKm: c.distanceKm || 1.8
        };
      });

    res.status(200).json({
      success: true,
      data: {
        orders: liveOrders,
        count: liveOrders.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Get live orders error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
