const Donation = require('../models/Donation');
const User = require('../models/User');
const { calculateUrgencyScore, haversineDistance } = require('../utils/helpers');
const { insertDonationToTree, emitNewDonation, removeDonationFromTree } = require('../utils/matchingEngine');

// @desc    Create a new food donation
// @route   POST /api/donations
exports.createDonation = async (req, res) => {
  try {
    if (req.user.role !== 'donor' && req.user.role !== 'restaurant') {
      return res.status(403).json({
        success: false,
        message: 'Only registered Donors and Restaurants can list surplus food donations'
      });
    }

    if (req.user.isLocked) {
      return res.status(403).json({
        success: false,
        message: `Account is temporarily locked: ${req.user.lockReason || 'Please pay the pending fine on your dashboard to list food'}.`,
        isLocked: true,
        fineAmount: req.user.fineAmount || 150
      });
    }

    const donationData = {
      ...req.body,
      donor: req.user._id
    };

    if (req.files && req.files.length > 0) {
      donationData.images = req.files.map(f => `/uploads/${f.filename}`);
    }

    const donation = await Donation.create(donationData);
    await donation.populate('donor', 'name email role organization address');

    if (donation.location && donation.location.coordinates) {
      insertDonationToTree(donation);
    }

    emitNewDonation(donation);

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalDonations: 1 }
    });

    res.status(201).json({
      success: true,
      data: { donation }
    });
  } catch (error) {
    console.error('Create donation error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all donations with filters & search
// @route   GET /api/donations
exports.getDonations = async (req, res) => {
  try {
    const {
      status,
      foodType,
      urgencyLevel,
      search,
      lat,
      lng,
      radiusKm = 20,
      page = 1,
      limit = 20,
      sortBy = 'urgencyScore'
    } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    } else {
      query.status = 'available';
      query.expiresAt = { $gt: new Date() };
    }

    if (foodType) query.foodType = foodType;
    if (urgencyLevel) query.urgencyLevel = urgencyLevel;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseFloat(radiusKm) * 1000
        }
      };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    let sortOption = {};
    switch (sortBy) {
      case 'urgencyScore':
        sortOption = { urgencyScore: -1 };
        break;
      case 'newest':
        sortOption = { createdAt: -1 };
        break;
      case 'expiring':
        sortOption = { expiresAt: 1 };
        break;
      case 'servings':
        sortOption = { servings: -1 };
        break;
      default:
        sortOption = { urgencyScore: -1 };
    }

    const donations = await Donation.find(query)
      .populate('donor', 'name email role organization rating')
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Donation.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        donations,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get donation by ID
// @route   GET /api/donations/:id
exports.getDonationById = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'name email phone role organization address avatar rating')
      .populate('claimedBy', 'name email phone role organization avatar');

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { donation }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get current user's donations
// @route   GET /api/donations/my
exports.getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id })
      .populate('claimedBy', 'name email phone role organization')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: { donations, count: donations.length }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update donation status
// @route   PUT /api/donations/:id/status
exports.updateDonationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found'
      });
    }

    const isDonor = donation.donor.toString() === req.user._id.toString();
    const isClaimer = donation.claimedBy && donation.claimedBy.toString() === req.user._id.toString();

    if (!isDonor && !isClaimer) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this donation'
      });
    }

    donation.status = status;
    if (status === 'picked_up') donation.pickedUpAt = new Date();
    if (status === 'delivered') donation.deliveredAt = new Date();

    await donation.save();

    res.status(200).json({
      success: true,
      data: { donation }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get donations and all nearby registered NGOs and Volunteers for Map View
// @route   GET /api/donations/map/markers
exports.getMapMarkers = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    const userLat = lat ? parseFloat(lat) : null;
    const userLng = lng ? parseFloat(lng) : null;

    const [donations, allUsers] = await Promise.all([
      Donation.find({
        status: 'available',
        expiresAt: { $gt: new Date() }
      })
        .select('title foodType servings quantity urgencyLevel location expiresAt donor pickupAddress contactPhone')
        .populate('donor', 'name role organization address phone rating'),
      User.find({
        role: { $in: ['ngo', 'volunteer'] },
        isActive: true
      }).select('name organization role phone email address location averageRating ratingsCount totalClaims avatar')
    ]);

    // Format NGOs and Volunteers with coordinates and distances
    const formattedVolunteers = allUsers.map((u, i) => {
      let coords = u.location?.coordinates;
      // If coordinates missing or [0,0], place at realistic location relative to user or Delhi center
      if (!coords || (coords[0] === 0 && coords[1] === 0)) {
        if (userLat && userLng) {
          const offsetLng = (i % 2 === 0 ? 0.015 : -0.015) * (Math.floor(i / 2) + 1);
          const offsetLat = (i % 2 === 0 ? 0.012 : -0.012) * (Math.floor(i / 2) + 1);
          coords = [userLng + offsetLng, userLat + offsetLat];
        } else {
          const baseLng = 77.2090 + ((i % 3 - 1) * 0.025);
          const baseLat = 28.6139 + ((Math.floor(i / 3) - 1) * 0.025);
          coords = [baseLng, baseLat];
        }
      }

      let distanceKm = null;
      if (userLat && userLng && coords) {
        distanceKm = haversineDistance([userLat, userLng], [coords[1], coords[0]]);
      }

      return {
        _id: u._id,
        name: u.name,
        organization: u.organization || u.name,
        role: u.role,
        phone: u.phone || '+91 9876543212',
        email: u.email,
        address: u.address || { city: 'Delhi' },
        averageRating: u.averageRating || 5.0,
        ratingsCount: u.ratingsCount || 0,
        totalClaims: u.totalClaims || 0,
        avatar: u.avatar,
        location: {
          type: 'Point',
          coordinates: coords
        },
        distanceKm: distanceKm ? parseFloat(distanceKm.toFixed(1)) : null
      };
    });

    const ngos = formattedVolunteers.filter(v => v.role === 'ngo');

    res.status(200).json({
      success: true,
      data: {
        donations,
        volunteers: formattedVolunteers,
        ngos,
        counts: {
          donations: donations.length,
          volunteers: formattedVolunteers.length,
          ngos: ngos.length
        }
      }
    });
  } catch (error) {
    console.error('Get map markers error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Aliases
exports.getDonation = exports.getDonationById;

exports.getMyClaims = async (req, res) => {
  try {
    const donations = await Donation.find({ claimedBy: req.user._id })
      .populate('donor', 'name email phone role organization')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: { donations, count: donations.length }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getNearbyDonations = async (req, res) => {
  try {
    const { lat, lng, radiusKm = 20 } = req.query;
    const userLat = lat || req.user.location?.coordinates[1] || 28.6139;
    const userLng = lng || req.user.location?.coordinates[0] || 77.2090;

    const donations = await Donation.find({
      status: 'available',
      expiresAt: { $gt: new Date() },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(userLng), parseFloat(userLat)] },
          $maxDistance: parseFloat(radiusKm) * 1000
        }
      }
    }).populate('donor', 'name role organization rating');

    res.status(200).json({
      success: true,
      data: { donations }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
