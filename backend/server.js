const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Load env vars
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const { initializeSocket } = require('./utils/socketManager');
const { matchingEngine } = require('./utils/matchingEngine');
const Donation = require('./models/Donation');
const User = require('./models/User');

// Route files
const authRoutes = require('./routes/auth');
const donationRoutes = require('./routes/donations');
const claimRoutes = require('./routes/claims');
const notificationRoutes = require('./routes/notifications');
const statsRoutes = require('./routes/stats');
const aiRoutes = require('./routes/ai');
const feedbackRoutes = require('./routes/feedback');
const fineRoutes = require('./routes/fines');
const chatRoutes = require('./routes/chat');
const liveOrdersRoutes = require('./routes/liveOrders');
const frequentNGORoutes = require('./routes/frequentNGOs');
const emailRoutes = require('./routes/email');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = initializeSocket(server);

// Middleware
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://food-bridge-olive.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({


  origin: function (origin, callback) {
    // Allow requests without an Origin header
    // (Postman, server-to-server, health checks, etc.)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/fines', fineRoutes);
app.use('/api/razorpay', fineRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/live-orders', liveOrdersRoutes);
app.use('/api/frequent-ngos', frequentNGORoutes);
app.use('/api/send-booking-email', emailRoutes);
app.use('/api/email', emailRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: '🌉 FoodBridge API is running!',
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
  });
}

// Connect to DB and start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    
    // Initialize matching engine with existing data
    const activeDonations = await Donation.find({ 
      status: 'available', 
      expiresAt: { $gt: new Date() } 
    });
    const activeVolunteers = await User.find({ 
      role: { $in: ['volunteer', 'ngo'] },
      isActive: true 
    });
    
    matchingEngine.rebuildFromData(activeDonations, activeVolunteers);
    console.log(`🧠 Matching engine initialized with ${activeDonations.length} donations and ${activeVolunteers.length} volunteers`);
    
    // Periodic cleanup - expire old donations
    setInterval(async () => {
      try {
        const result = await Donation.updateMany(
          { status: 'available', expiresAt: { $lt: new Date() } },
          { status: 'expired' }
        );
        if (result.modifiedCount > 0) {
          console.log(`♻️ Expired ${result.modifiedCount} donations`);
          // Rebuild matching engine
          const freshDonations = await Donation.find({ 
            status: 'available', 
            expiresAt: { $gt: new Date() } 
          });
          matchingEngine.rebuildFromData(freshDonations, activeVolunteers);
        }
      } catch (err) {
        console.error('Cleanup error:', err);
      }
    }, 5 * 60 * 1000); // Every 5 minutes

    server.listen(PORT, () => {
      console.log(`
    ╔══════════════════════════════════════════╗
    ║                                          ║
    ║   🌉 FoodBridge Server Running!          ║
    ║   🚀 Port: ${PORT}                         ║
    ║   📡 WebSocket: Active                   ║
    ║   🧠 Matching Engine: Ready              ║
    ║   📊 DSA Algorithms: Loaded              ║
    ║                                          ║
    ╚══════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error);
    process.exit(1);
  }
};

startServer();
