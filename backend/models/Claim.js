const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
  donation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donation',
    required: true
  },
  claimedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  donor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'picked_up', 'delivered', 'cancelled'],
    default: 'pending'
  },
  estimatedPickupTime: {
    type: Date,
    required: true
  },
  actualPickupTime: {
    type: Date,
    default: null
  },
  deliveredTime: {
    type: Date,
    default: null
  },
  volunteerNotes: {
    type: String,
    default: '',
    maxlength: 300
  },
  rating: {
    fromDonor: { type: Number, min: 1, max: 5, default: null },
    fromVolunteer: { type: Number, min: 1, max: 5, default: null }
  },
  distanceKm: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

claimSchema.index({ donation: 1, claimedBy: 1 });
claimSchema.index({ status: 1 });

module.exports = mongoose.model('Claim', claimSchema);