/**
 * AI Controller - Smart suggestions and insights
 * Uses rule-based AI (no external API needed) + optional Gemini integration
 */

const Donation = require('../models/Donation');
const { matchingEngine } = require('../utils/matchingEngine');

// @desc    Get AI-powered donation suggestions
// @route   POST /api/ai/suggestions
exports.getSuggestions = async (req, res) => {
  try {
    const { lat, lng, role, preferences } = req.body;

    let suggestions = [];

    if (role === 'volunteer' || role === 'ngo') {
      // Find best matches using our matching engine
      const matches = matchingEngine.findMatchesForVolunteer(
        [parseFloat(lat), parseFloat(lng)],
        15 // 15km radius
      );

      suggestions = matches.map(match => ({
        type: 'pickup_suggestion',
        title: match.data.title,
        distance: `${match.distance.toFixed(1)} km away`,
        matchScore: Math.round(match.matchScore),
        urgency: match.data.urgencyScore > 70 ? 'High' : match.data.urgencyScore > 40 ? 'Medium' : 'Low',
        reason: match.data.urgencyScore > 70 
          ? '⚠️ Expiring soon - Urgent pickup needed!'
          : match.distance < 2 
            ? '📍 Very close to your location'
            : `🍽️ ${match.data.servings} servings can feed many people`,
        donationId: match.data.id
      }));
    }

    // Smart tips based on data analysis
    const tips = generateSmartTips(role);

    res.status(200).json({
      success: true,
      data: {
        suggestions: suggestions.slice(0, 5),
        tips,
        timestamp: new Date()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Analyze food waste patterns
// @route   GET /api/ai/analytics
exports.getAnalytics = async (req, res) => {
  try {
    // Time-based analysis
    const hourlyDonations = await Donation.aggregate([
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 },
          avgServings: { $avg: '$servings' }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Food type analysis
    const foodTypeAnalysis = await Donation.aggregate([
      {
        $group: {
          _id: '$foodType',
          totalDonations: { $sum: 1 },
          totalServings: { $sum: '$servings' },
          avgUrgency: { $avg: '$urgencyScore' },
          claimedCount: {
            $sum: { $cond: [{ $in: ['$status', ['claimed', 'picked_up', 'delivered']] }, 1, 0] }
          },
          expiredCount: {
            $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] }
          }
        }
      }
    ]);

    // Calculate claim rate per food type
    const analysisWithRates = foodTypeAnalysis.map(ft => ({
      ...ft,
      claimRate: ft.totalDonations > 0 
        ? Math.round((ft.claimedCount / ft.totalDonations) * 100) 
        : 0,
      wasteRate: ft.totalDonations > 0
        ? Math.round((ft.expiredCount / ft.totalDonations) * 100)
        : 0
    }));

    // Generate AI insights
    const insights = generateInsights(hourlyDonations, analysisWithRates);

    res.status(200).json({
      success: true,
      data: {
        hourlyDonations,
        foodTypeAnalysis: analysisWithRates,
        insights
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    AI Chat endpoint for food donation queries
// @route   POST /api/ai/chat
exports.aiChat = async (req, res) => {
  try {
    const { message } = req.body;
    
    // Smart rule-based chatbot
    const response = generateChatResponse(message);
    
    res.status(200).json({
      success: true,
      data: { response }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Helper functions
function generateSmartTips(role) {
  const tips = {
    donor: [
      "🕐 Post donations at least 3 hours before expiry for better pickup chances",
      "📸 Clear photos increase claim rate by 60%",
      "📍 Accurate location helps volunteers reach you faster",
      "🏷️ Specify dietary info (veg/vegan/halal) to match with the right NGOs",
      "📦 Pack food in sealed containers for safe transportation"
    ],
    volunteer: [
      "🗺️ Enable location to see nearby donations in real-time",
      "⏰ Critical urgency donations need pickup within 1 hour",
      "📱 Turn on notifications to never miss a nearby donation",
      "🚗 Plan routes with multiple pickups to maximize impact",
      "⭐ Higher ratings get priority notifications for new donations"
    ],
    ngo: [
      "📊 Track your impact through the dashboard",
      "🤝 Connect with regular donors for scheduled pickups",
      "📋 Specify your capacity to receive appropriate donations",
      "🏢 Update your operating hours for better matching",
      "📣 Share your impact stats to attract more donors"
    ],
    restaurant: [
      "🍕 End-of-day surplus? Post it before closing time",
      "📅 Set up recurring donations for daily surplus",
      "🏷️ Label food types clearly for allergy-safe distribution",
      "♻️ Track your food waste reduction through our analytics",
      "🤝 Partner with nearby NGOs for regular pickups"
    ]
  };

  return tips[role] || tips.donor;
}

function generateInsights(hourlyData, foodTypeData) {
  const insights = [];

  // Peak donation hours
  if (hourlyData.length > 0) {
    const peak = hourlyData.reduce((max, h) => h.count > max.count ? h : max, hourlyData[0]);
    insights.push({
      type: 'peak_hours',
      icon: '⏰',
      title: 'Peak Donation Time',
      message: `Most donations are posted around ${peak._id}:00. Volunteers should be active during this time.`
    });
  }

  // Highest waste food type
  const highWaste = foodTypeData.filter(f => f.wasteRate > 30);
  if (highWaste.length > 0) {
    insights.push({
      type: 'waste_alert',
      icon: '⚠️',
      title: 'High Waste Alert',
      message: `${highWaste.map(h => h._id).join(', ')} category has ${highWaste[0].wasteRate}% waste rate. More volunteers needed!`
    });
  }

  // Best performing category
  const bestCategory = foodTypeData.reduce((best, f) => 
    f.claimRate > (best?.claimRate || 0) ? f : best, null
  );
  if (bestCategory) {
    insights.push({
      type: 'success_story',
      icon: '🌟',
      title: 'Best Performing Category',
      message: `${bestCategory._id} has ${bestCategory.claimRate}% claim rate with ${bestCategory.totalServings} total servings distributed!`
    });
  }

  insights.push({
    type: 'tip',
    icon: '💡',
    title: 'Did You Know?',
    message: 'Each meal rescued prevents approximately 1.25 kg of CO2 emissions from food decomposition in landfills.'
  });

  return insights;
}

function generateChatResponse(message) {
  const msg = message.toLowerCase();
  
  if (msg.includes('how') && (msg.includes('donate') || msg.includes('list'))) {
    return {
      text: "To donate food:\n1. Click 'Donate Food' button\n2. Fill in food details (type, quantity, servings)\n3. Set expiry time and upload photos\n4. Add pickup address\n5. Submit! Nearby volunteers will be notified instantly 🎉",
      type: 'guide'
    };
  }
  
  if (msg.includes('claim') || msg.includes('pickup') || msg.includes('collect')) {
    return {
      text: "To claim a donation:\n1. Browse available donations on the map or list\n2. Click on a donation to see details\n3. Hit 'Claim This Donation'\n4. Set your estimated pickup time\n5. Navigate to the pickup location\n6. Mark as 'Picked Up' when collected ✅",
      type: 'guide'
    };
  }
  
  if (msg.includes('urgent') || msg.includes('expir')) {
    return {
      text: "🔴 Critical: < 1 hour left\n🟠 High: 1-3 hours left\n🟡 Medium: 3-12 hours left\n🟢 Low: 12+ hours left\n\nCritical donations appear at the top and trigger instant notifications to nearby volunteers!",
      type: 'info'
    };
  }
  
  if (msg.includes('safe') || msg.includes('quality') || msg.includes('hygiene')) {
    return {
      text: "Food Safety Guidelines:\n✅ Food must be properly stored at safe temperatures\n✅ Pack in sealed, clean containers\n✅ Label all allergens clearly\n✅ Cooked food should be donated within 2 hours of preparation\n✅ Never donate expired or spoiled food\n✅ Raw meat must be kept below 4°C",
      type: 'safety'
    };
  }
  
  if (msg.includes('impact') || msg.includes('stats') || msg.includes('how much')) {
    return {
      text: "Check your impact dashboard to see:\n📊 Total meals you've helped serve\n🌍 CO2 emissions prevented\n♻️ Food waste reduced (in kg)\n⭐ Your community rating\n\nEvery meal counts! You're making a real difference 💪",
      type: 'motivation'
    };
  }

  return {
    text: "I'm FoodBridge AI! I can help you with:\n🍕 How to donate food\n🚗 How to claim & pickup\n⏰ Understanding urgency levels\n✅ Food safety guidelines\n📊 Your impact statistics\n\nJust ask me anything about food donation!",
    type: 'default'
  };
}

module.exports = exports;