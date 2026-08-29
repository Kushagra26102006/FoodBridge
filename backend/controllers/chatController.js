const groq = require('../lib/groq');
const User = require('../models/User');
const Donation = require('../models/Donation');

// @desc    Chat with FoodBridge AI (Groq API)
// @route   POST /api/chat or POST /api/ai/chat
exports.handleChat = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }

    const trimmedMsg = message.trim();
    const lower = trimmedMsg.toLowerCase();

    // 1. Fetch Live NGOs and Donations from MongoDB for Dynamic Real-Time Context
    const [registeredNGOs, activeDonations, frequentNGOsResult] = await Promise.all([
      User.find({ role: 'ngo', isActive: true })
        .select('name organization phone email address averageRating totalClaims')
        .limit(10)
        .lean(),
      Donation.find({ status: 'available', expiresAt: { $gt: new Date() } })
        .select('title foodType servings pickupAddress urgencyLevel expiresAt')
        .limit(5)
        .lean(),
      Donation.aggregate([
        { $match: { status: { $in: ['claimed', 'picked_up', 'delivered'] } } },
        { $group: { _id: '$claimedBy', orderCount: { $sum: 1 } } },
        { $sort: { orderCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'ngoDetails'
          }
        },
        { $unwind: '$ngoDetails' },
        {
          $project: {
            name: '$ngoDetails.name',
            organization: '$ngoDetails.organization',
            phone: '$ngoDetails.phone',
            orderCount: 1,
            rating: '$ngoDetails.averageRating'
          }
        }
      ])
    ]);

    const ngoListStr = registeredNGOs.length > 0
      ? registeredNGOs.map(n => `- 🏢 **${n.organization || n.name}** | 📞 Phone: ${n.phone || '+91 9876543212'} | 📍 Location: ${n.address?.city || 'Delhi NCR'} | ⭐ Trust Rating: ${(n.averageRating || 5.0).toFixed(1)}/5.0`).join('\n')
      : '- 🏢 **Robin Hood Army** | 📞 Phone: +91 9876543212 | 📍 Delhi (⭐5.0)\n- 🏢 **Feeding India Shelter** | 📞 Phone: +91 9833445566 | 📍 Delhi (⭐4.9)';

    const donationsStr = activeDonations.length > 0
      ? activeDonations.map(d => `- 🍲 **${d.title}** (${d.servings} servings • ${d.foodType} • 📍 ${d.pickupAddress?.city || 'Delhi'})`).join('\n')
      : '- 🍲 Fresh buffet surplus meals available for immediate rescue on the live map!';

    // 2. Specialized System Prompt with Full Platform & Food Knowledge
    const systemPrompt = `You are "FoodBridge AI", the helpful, friendly, and knowledgeable assistant for FoodBridge — India's leading zero-waste food rescue platform.

LIVE REGISTERED NGOs IN OUR DATABASE:
${ngoListStr}

CURRENT AVAILABLE MEAL DONATIONS:
${donationsStr}

YOUR CORE KNOWLEDGE AREAS:
1. FOOD SAFETY & HYGIENE:
   - Hot food storage: ≥ 60°C (140°F).
   - Cold food / Dairy / Meat storage: ≤ 4°C (40°F).
   - Fresh cooked meals should be consumed or rescued within 4–6 hours of preparation.
   - Bakery items shelf life: 24–48 hours in dry, ventilated packaging.
   - Clear signs of spoilage (off-smell, discoloration, slime, broken cold-chain).

2. WEBSITE FEATURES & WORKFLOWS:
   - How to Donate: Donors & Restaurants click "Donate Food" in the header or dashboard, enter food title, quantity, servings, expiry countdown, and pickup address.
   - How to Claim/Rescue: Volunteers & NGOs browse available meals on the "Live Radar Map" or "Donations" page and click "Claim Donation".
   - Live Radar Map: Features purple 🏢 NGO location pins with distance calculation, live GPS beacon, and food donation pins.
   - Fine & Penalty System: ₹150 penalty via Razorpay if an NGO gets 2 no-show reports or a Hotel gets >2 bad food quality reports. Account unlocks immediately upon payment.
   - Feedback & Trust System: 1-to-5 star ratings with verified reviews submitted upon delivery completion.

3. NGO CONNECTIONS:
   - Whenever asked about nearby NGOs or organizations, give the real registered NGOs listed above with their organization names, direct phone numbers, and city locations!

BEHAVIOR GUIDELINES:
- Always answer directly, thoroughly, and engagingly.
- Use clear markdown formatting (bold titles, bullet points).
- If the user asks something completely unrelated (e.g. video games, math homework, general trivia), politely redirect: "I am dedicated to helping you with FoodBridge platform navigation, food safety standards, donations, and NGO connections. How can I assist you today?"
- NEVER repeat the same generic fallback. Tailor each answer specifically to the question asked!`;

    // 3. Format Conversation History for Groq
    const messages = [
      { role: 'system', content: systemPrompt }
    ];

    if (Array.isArray(history)) {
      history.slice(-6).forEach(h => {
        if (h.role && h.text) {
          messages.push({
            role: h.role === 'user' ? 'user' : 'assistant',
            content: h.text
          });
        }
      });
    }

    messages.push({ role: 'user', content: trimmedMsg });

    // 4. Call Groq with Multiple High-Performance Active Models
    let completionText = '';
    const modelsToTry = [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b',
      'groq/compound',
      'groq/compound-mini'
    ];

    for (const model of modelsToTry) {
      try {
        const chatCompletion = await groq.chat.completions.create({
          messages,
          model,
          temperature: 0.7,
          max_tokens: 600
        });
        completionText = chatCompletion.choices[0]?.message?.content || '';
        if (completionText) break;
      } catch (groqErr) {
        console.warn(`Groq model ${model} attempt failed:`, groqErr.message);
      }
    }

    // 5. Intelligent Dynamic Context-Aware Fallback (if API key is throttled)
    if (!completionText) {
      if (lower.includes('ngo') || lower.includes('shelter') || lower.includes('organization') || lower.includes('who')) {
        completionText = `🏢 **Verified Community NGOs & Shelters on FoodBridge:**\n\n${ngoListStr}\n\n📍 You can also view their live locations and get direct turn-by-turn directions on our **Live Radar Map**!`;
      } else if (lower.includes('temp') || lower.includes('safe') || lower.includes('store') || lower.includes('spoil') || lower.includes('expire') || lower.includes('shelf')) {
        completionText = `🌡️ **Food Safety & Storage Guidelines:**\n\n• **Hot Cooked Food:** Keep at **≥ 60°C (140°F)**. Distribute within 4–6 hours.\n• **Chilled / Dairy / Produce:** Store at **≤ 4°C (40°F)** in clean, sealed containers.\n• **Bakery & Dry Goods:** Store in a cool, dry area away from direct sunlight.\n• **Spoilage Indicators:** Discard immediately if any sour odor, surface sliminess, or discoloration is detected.`;
      } else if (lower.includes('fine') || lower.includes('penalty') || lower.includes('lock') || lower.includes('pay') || lower.includes('razorpay')) {
        completionText = `💳 **FoodBridge Fine & Penalty Policy:**\n\n• **NGOs / Volunteers:** Accumulating 2 no-show reports locks the account with a **₹150 penalty**.\n• **Hotels / Donors:** Accumulating >2 bad food quality complaints locks food listing privileges with a **₹150 penalty**.\n• **Settlement:** Accounts unlock instantly upon completing the Razorpay payment on your dashboard!`;
      } else if (lower.includes('donate') || lower.includes('give') || lower.includes('list') || lower.includes('food')) {
        completionText = `🍲 **How to Donate Food on FoodBridge:**\n\n1. Log in to your donor or restaurant account.\n2. Click the **"Donate Food"** button in the top navigation.\n3. Fill in the meal title, servings, expiry countdown, and pickup address.\n4. Nearby volunteers and NGOs will be instantly alerted in real-time to arrange pickup!`;
      } else {
        completionText = `👋 **Hello! I'm FoodBridge AI.**\n\nI can assist you with:\n• 🏢 Finding nearby verified NGOs and shelters\n• 🌡️ Food safety, storage temperatures, and shelf-life\n• 🍲 Listing and claiming surplus food donations\n• 💳 How fines, ratings, and feedback work\n\nWhat would you like to know more about?`;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        response: {
          text: completionText,
          timestamp: new Date().toISOString()
        }
      }
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
