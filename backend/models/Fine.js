const mongoose = require('mongoose');

const fineSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required']
  },
  role: {
    type: String,
    enum: ['donor', 'restaurant', 'volunteer', 'ngo'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    default: 150
  },
  currency: {
    type: String,
    default: 'INR'
  },
  reason: {
    type: String,
    required: true
  },
  complaintCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'waived'],
    default: 'pending'
  },
  razorpayOrderId: {
    type: String,
    default: ''
  },
  razorpayPaymentId: {
    type: String,
    default: ''
  },
  paidAt: {
    type: Date
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Fine', fineSchema);
