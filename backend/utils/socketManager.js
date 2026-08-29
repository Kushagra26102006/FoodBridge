/**
 * WebSocket Manager for real-time features
 * Handles live donation updates, notifications, and map markers
 */

const socketIO = require('socket.io');

let io = null;
const connectedUsers = new Map(); // userId -> socketId

function initializeSocket(server) {
  io = socketIO(server, {
    cors: {
      origin: process.env.NODE_ENV === 'production' 
        ? false 
        : ['http://localhost:3000', 'http://localhost:3001'],
      methods: ['GET', 'POST'],
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins with their userId
    socket.on('user:join', (userId) => {
      connectedUsers.set(userId, socket.id);
      socket.userId = userId;
      console.log(`👤 User ${userId} connected via socket ${socket.id}`);
    });

    // User joins a location-based room
    socket.on('location:join', ({ lat, lng, radiusKm }) => {
      // Create a room based on grid cell (simple spatial partitioning)
      const cellSize = 0.1; // ~11km grid cells
      const cellX = Math.floor(lat / cellSize);
      const cellY = Math.floor(lng / cellSize);
      const room = `geo_${cellX}_${cellY}`;
      socket.join(room);
      socket.geoRoom = room;
      console.log(`📍 Socket ${socket.id} joined geo room: ${room}`);
    });

    // Listen for real-time location updates (for delivery tracking)
    socket.on('location:update', (data) => {
      if (data.claimId) {
        io.to(`claim_${data.claimId}`).emit('volunteer:location', {
          lat: data.lat,
          lng: data.lng,
          timestamp: Date.now()
        });
      }
    });

    // Join claim-specific room for tracking
    socket.on('claim:track', (claimId) => {
      socket.join(`claim_${claimId}`);
    });

    socket.on('disconnect', () => {
      if (socket.userId) {
        connectedUsers.delete(socket.userId);
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
}

// Emit new donation to nearby users
function emitNewDonation(donation) {
  if (!io) return;
  
  const coords = donation.location.coordinates;
  const cellSize = 0.1;
  const cellX = Math.floor(coords[1] / cellSize);
  const cellY = Math.floor(coords[0] / cellSize);
  
  // Emit to nearby grid cells (3x3 grid around donation)
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const room = `geo_${cellX + dx}_${cellY + dy}`;
      io.to(room).emit('donation:new', donation);
    }
  }
  
  // Also emit globally for map updates
  io.emit('donation:created', donation);
}

// Emit donation claimed
function emitDonationClaimed(donation, claimedBy) {
  if (!io) return;
  io.emit('donation:claimed', { donationId: donation._id, claimedBy });
  
  // Notify donor
  const donorSocketId = connectedUsers.get(donation.donor.toString());
  if (donorSocketId) {
    io.to(donorSocketId).emit('notification:new', {
      type: 'donation_claimed',
      title: 'Donation Claimed!',
      message: `Your donation "${donation.title}" has been claimed`,
      donationId: donation._id
    });
  }
}

// Emit status update
function emitStatusUpdate(donationId, status, userId) {
  if (!io) return;
  io.emit('donation:statusUpdate', { donationId, status });
  
  const userSocketId = connectedUsers.get(userId);
  if (userSocketId) {
    io.to(userSocketId).emit('notification:new', {
      type: `donation_${status}`,
      title: `Donation ${status.replace('_', ' ')}!`,
      message: `Donation status updated to: ${status}`,
      donationId
    });
  }
}

// Send notification to specific user
function sendNotification(userId, notification) {
  if (!io) return;
  const socketId = connectedUsers.get(userId);
  if (socketId) {
    io.to(socketId).emit('notification:new', notification);
  }
}

// Emit live stats update
function emitStatsUpdate(stats) {
  if (!io) return;
  io.emit('stats:update', stats);
}

module.exports = {
  initializeSocket,
  getIO,
  emitNewDonation,
  emitDonationClaimed,
  emitStatusUpdate,
  sendNotification,
  emitStatsUpdate,
  connectedUsers
};