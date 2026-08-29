const crypto = require('crypto');
const razorpay = require('../lib/razorpay');
const Fine = require('../models/Fine');
const Payment = require('../models/Payment');
const User = require('../models/User');

// @desc    Get current fine status for logged-in user
// @route   GET /api/fines
exports.getFineStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const pendingFine = await Fine.findOne({
      user: req.user._id,
      status: 'pending'
    }).sort({ createdAt: -1 });

    const paymentHistory = await Payment.find({ user: req.user._id }).sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: {
        isLocked: user.isLocked,
        hasPendingFine: user.hasPendingFine || !!pendingFine,
        fineAmount: user.fineAmount || 150,
        lockReason: user.lockReason,
        pendingFine,
        paymentHistory,
        noShowComplaintsCount: user.noShowComplaintsCount || 0,
        badQualityComplaintsCount: user.badQualityComplaintsCount || 0
      }
    });
  } catch (error) {
    console.error('Get fine status error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Initiate Razorpay order for paying fine (₹150)
// @route   POST /api/fines/pay
exports.createFineOrder = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const amountInINR = user.fineAmount || 150;
    const amountInPaise = amountInINR * 100; // Razorpay expects amount in paise

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `fine_rcpt_${Date.now().toString().slice(-8)}`,
      notes: {
        userId: user._id.toString(),
        userName: user.name,
        role: user.role,
        reason: user.lockReason || 'Community policy violation penalty'
      }
    };

    const order = await razorpay.orders.create(options);

    // Link order to pending fine if exists
    let fine = await Fine.findOne({ user: user._id, status: 'pending' });
    if (!fine) {
      fine = await Fine.create({
        user: user._id,
        role: user.role,
        amount: amountInINR,
        reason: user.lockReason || 'Policy violation fine',
        status: 'pending'
      });
    }

    fine.razorpayOrderId = order.id;
    await fine.save();

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID || 'rzp_test_TVKXaccbF6UWl4',
        fineId: fine._id
      }
    });
  } catch (error) {
    console.error('Create fine order error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to initialize payment gateway'
    });
  }
};

// @desc    Verify Razorpay payment and unlock user account
// @route   POST /api/fines/verify or POST /api/razorpay/verify
exports.verifyFinePayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, fineId } = req.body;
    const secret = process.env.RAZORPAY_KEY_SECRET || 'znM7bMb205EyyMP7bNS8j9PI';

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing required Razorpay verification parameters'
      });
    }

    // Verify HMAC SHA256 signature
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature. Payment verification failed.'
      });
    }

    // Update Fine record
    let fine;
    if (fineId) {
      fine = await Fine.findById(fineId);
    } else {
      fine = await Fine.findOne({ razorpayOrderId: razorpay_order_id });
    }

    if (fine) {
      fine.status = 'paid';
      fine.razorpayPaymentId = razorpay_payment_id;
      fine.paidAt = new Date();
      await fine.save();
    }

    // Create Payment record
    const payment = await Payment.create({
      user: req.user._id,
      fine: fine ? fine._id : undefined,
      transactionId: `TXN_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      amount: 150,
      currency: 'INR',
      reason: fine ? fine.reason : 'Fine penalty settlement',
      status: 'captured',
      date: new Date()
    });

    // Unlock User account
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        isLocked: false,
        hasPendingFine: false,
        fineAmount: 0,
        lockReason: ''
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: '🎉 Fine payment verified successfully! Your account has been unlocked.',
      data: {
        payment,
        user: {
          _id: updatedUser._id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
          isLocked: updatedUser.isLocked,
          hasPendingFine: updatedUser.hasPendingFine
        }
      }
    });
  } catch (error) {
    console.error('Verify fine payment error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
