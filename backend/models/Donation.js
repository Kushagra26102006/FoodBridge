const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  donor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Food title is required'],
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 500
  },
  foodType: {
    type: String,
    enum: ['cooked', 'raw', 'packaged', 'beverages', 'bakery', 'fruits_vegetables', 'dairy', 'mixed'],
    required: [true, 'Food type is required']
  },
  quantity: {
    amount: { type: Number, required: true, min: 1 },
    unit: { 
      type: String, 
      enum: ['kg', 'liters', 'pieces', 'plates', 'boxes', 'packets'],
      required: true 
    }
  },
  servings: {
    type: Number,
    required: [true, 'Estimated servings is required'],
    min: 1
  },
  images: [{
    type: String
  }],
  pickupAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    landmark: { type: String, default: '' }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    }
  },
  expiresAt: {
    type: Date,
    required: [true, 'Expiry time is required']
  },
  urgencyLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  urgencyScore: {
    type: Number,
    default: 50,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['available', 'claimed', 'picked_up', 'delivered', 'expired', 'cancelled'],
    default: 'available'
  },
  claimedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  claimedAt: {
    type: Date,
    default: null
  },
  pickedUpAt: {
    type: Date,
    default: null
  },
  deliveredAt: {
    type: Date,
    default: null
  },
  dietaryInfo: {
    isVegetarian: { type: Boolean, default: false },
    isVegan: { type: Boolean, default: false },
    isHalal: { type: Boolean, default: false },
    allergens: [{ type: String }],
    isGlutenFree: { type: Boolean, default: false }
  },
  contactPhone: {
    type: String,
    required: true
  },
  specialInstructions: {
    type: String,
    default: '',
    maxlength: 300
  },
  temperature: {
    type: String,
    enum: ['hot', 'cold', 'room_temperature', 'frozen'],
    default: 'room_temperature'
  }
}, {
  timestamps: true
});

// Geospatial index
donationSchema.index({ location: '2dsphere' });
donationSchema.index({ status: 1, expiresAt: 1 });
donationSchema.index({ urgencyScore: -1 });
donationSchema.index({ createdAt: -1 });

// Calculate urgency score before saving
donationSchema.pre('save', function(next) {
  if (this.isModified('expiresAt') || this.isNew) {
    const now = new Date();
    const expiresAt = new Date(this.expiresAt);
    const hoursLeft = (expiresAt - now) / (1000 * 60 * 60);
    
    // Urgency score: higher = more urgent
    if (hoursLeft <= 1) {
      this.urgencyScore = 100;
      this.urgencyLevel = 'critical';
    } else if (hoursLeft <= 3) {
      this.urgencyScore = 85;
      this.urgencyLevel = 'high';
    } else if (hoursLeft <= 6) {
      this.urgencyScore = 60;
      this.urgencyLevel = 'medium';
    } else if (hoursLeft <= 12) {
      this.urgencyScore = 40;
      this.urgencyLevel = 'medium';
    } else {
      this.urgencyScore = 20;
      this.urgencyLevel = 'low';
    }

    // Boost score based on servings (more servings = more important to save)
    this.urgencyScore = Math.min(100, this.urgencyScore + Math.min(15, this.servings / 5));
  }
  next();
});

module.exports = mongoose.model('Donation', donationSchema);