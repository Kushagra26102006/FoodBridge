const User = require('../models/User');
const Donation = require('../models/Donation');
const Claim = require('../models/Claim');

// @desc    Get frequently ordering NGOs sorted by rescue frequency
// @route   GET /api/frequent-ngos
exports.getFrequentNGOs = async (req, res) => {
  try {
    // 1. Aggregate claims by claimedBy (NGOs)
    const aggregatedClaims = await Claim.aggregate([
      { $match: { status: { $in: ['claimed', 'picked_up', 'delivered'] } } },
      { $group: { _id: '$claimedBy', totalOrders: { $sum: 1 } } },
      { $sort: { totalOrders: -1 } }
    ]);

    const claimMap = new Map();
    aggregatedClaims.forEach(item => {
      claimMap.set(item._id.toString(), item.totalOrders);
    });

    // 2. Fetch all registered NGOs
    const ngos = await User.find({ role: 'ngo', isActive: true })
      .select('name organization phone email address avatar averageRating ratingsCount totalClaims createdAt')
      .lean();

    // 3. Merge order frequency & sort
    const formattedNGOs = ngos.map(ngo => {
      const ordersCount = claimMap.get(ngo._id.toString()) || ngo.totalClaims || 0;
      return {
        _id: ngo._id,
        name: ngo.name,
        organization: ngo.organization || ngo.name,
        phone: ngo.phone || '+91 9876543212',
        email: ngo.email,
        city: ngo.address?.city || 'Delhi',
        address: ngo.address,
        avatar: ngo.avatar,
        ordersReceivedCount: ordersCount,
        averageRating: ngo.averageRating || 5.0,
        ratingsCount: ngo.ratingsCount || 0
      };
    });

    // Sort descending by order frequency
    formattedNGOs.sort((a, b) => b.ordersReceivedCount - a.ordersReceivedCount);

    res.status(200).json({
      success: true,
      data: {
        ngos: formattedNGOs,
        count: formattedNGOs.length
      }
    });
  } catch (error) {
    console.error('Get frequent NGOs error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
