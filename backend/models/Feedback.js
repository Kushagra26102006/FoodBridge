const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  donation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donation',
    required: [true, 'Donation order reference is required']
  },
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reviewer is required']
  },
  reviewee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Reviewee is required']
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1 star'],
    max: [5, 'Rating cannot exceed 5 stars']
  },
  comment: {
    type: String,
    trim: true,
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  isComplaint: {
    type: Boolean,
    default: false
  },
  complaintType: {
    type: String,
    enum: ['none', 'bad_food_quality', 'no_show', 'other'],
    default: 'none'
  },
  reviewerRole: {
    type: String,
    enum: ['donor', 'restaurant', 'volunteer', 'ngo']
  },
  revieweeRole: {
    type: String,
    enum: ['donor', 'restaurant', 'volunteer', 'ngo']
  }
}, {
  timestamps: true
});

// Each party can submit feedback only once per completed order
feedbackSchema.index({ donation: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
