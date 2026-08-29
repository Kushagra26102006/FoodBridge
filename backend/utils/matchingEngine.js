/**
 * Smart Matching Engine
 * Combines Priority Queue + KD-Tree + Graph for optimal donor-volunteer matching
 * This is the BRAIN of FoodBridge
 */

const { DonationPriorityQueue } = require('./priorityQueue');
const { KDTree } = require('./kdTree');
const { buildLocationGraph, haversineDistance } = require('./graphRouter');

class MatchingEngine {
  constructor() {
    this.donationQueue = new DonationPriorityQueue();
    this.donationTree = new KDTree(2);
    this.volunteerTree = new KDTree(2);
  }

  // Index a new donation
  indexDonation(donation) {
    // Add to priority queue
    this.donationQueue.addDonation(donation);
    
    // Add to KD-Tree for spatial search
    const coords = donation.location.coordinates;
    this.donationTree.insert(
      [coords[1], coords[0]], // [lat, lng] - MongoDB stores [lng, lat]
      {
        id: donation._id.toString(),
        title: donation.title,
        servings: donation.servings,
        urgencyScore: donation.urgencyScore,
        foodType: donation.foodType,
        expiresAt: donation.expiresAt
      }
    );
  }

  // Index a volunteer/NGO location
  indexVolunteer(user) {
    const coords = user.location.coordinates;
    this.volunteerTree.insert(
      [coords[1], coords[0]],
      {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
        rating: user.rating,
        totalClaims: user.totalClaims
      }
    );
  }

  // Find best matches for a volunteer at given location
  findMatchesForVolunteer(volunteerCoords, radiusKm = 10, maxResults = 10) {
    // Step 1: Find nearby donations using KD-Tree (O(sqrt(n)))
    const nearbyDonations = this.donationTree.findWithinRadius(
      volunteerCoords,
      radiusKm
    );

    // Step 2: Score each donation (urgency + proximity + servings)
    const scored = nearbyDonations.map(d => ({
      ...d,
      matchScore: this._calculateMatchScore(d)
    }));

    // Step 3: Sort by match score (highest first)
    scored.sort((a, b) => b.matchScore - a.matchScore);

    return scored.slice(0, maxResults);
  }

  // Find best volunteers for a donation
  findVolunteersForDonation(donationCoords, radiusKm = 15, maxResults = 5) {
    const nearbyVolunteers = this.volunteerTree.findWithinRadius(
      donationCoords,
      radiusKm
    );

    // Score volunteers based on proximity and reliability
    const scored = nearbyVolunteers.map(v => ({
      ...v,
      score: this._calculateVolunteerScore(v)
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxResults);
  }

  // Get most urgent donations
  getMostUrgent(count = 10) {
    return this.donationQueue.getMostUrgent(count);
  }

  // Calculate optimal pickup route for a volunteer with multiple claims
  calculateOptimalRoute(volunteerLocation, donationLocations) {
    const allLocations = [
      { id: 'volunteer', coordinates: volunteerLocation },
      ...donationLocations.map((loc, i) => ({
        id: `donation_${i}`,
        coordinates: loc
      }))
    ];

    const graph = buildLocationGraph(allLocations);
    const waypoints = donationLocations.map((_, i) => `donation_${i}`);
    
    return graph.findOptimalRoute('volunteer', waypoints);
  }

  // Private: Calculate match score
  _calculateMatchScore(donationResult) {
    const { data, distance } = donationResult;
    
    // Urgency weight (0-100) * 0.4
    const urgencyComponent = (data.urgencyScore || 50) * 0.4;
    
    // Proximity weight (closer = higher score) * 0.35
    const maxDistance = 15; // km
    const proximityComponent = Math.max(0, (1 - distance / maxDistance)) * 100 * 0.35;
    
    // Servings weight (more servings = higher impact) * 0.25
    const servingsComponent = Math.min(100, (data.servings / 50) * 100) * 0.25;
    
    return urgencyComponent + proximityComponent + servingsComponent;
  }

  // Private: Calculate volunteer reliability score
  _calculateVolunteerScore(volunteerResult) {
    const { data, distance } = volunteerResult;
    
    // Proximity (closer is better)
    const proximityScore = Math.max(0, (1 - distance / 20)) * 50;
    
    // Rating
    const ratingScore = (data.rating || 3) * 5;
    
    // Experience
    const experienceScore = Math.min(25, (data.totalClaims || 0) * 2.5);
    
    return proximityScore + ratingScore + experienceScore;
  }

  // Rebuild trees (call periodically)
  rebuildFromData(donations, volunteers) {
    this.donationQueue = new DonationPriorityQueue();
    this.donationTree = new KDTree(2);
    this.volunteerTree = new KDTree(2);

    // Build donation structures
    const donationPoints = donations.map(d => ({
      point: [d.location.coordinates[1], d.location.coordinates[0]],
      data: {
        id: d._id.toString(),
        title: d.title,
        servings: d.servings,
        urgencyScore: d.urgencyScore,
        foodType: d.foodType,
        expiresAt: d.expiresAt
      }
    }));

    if (donationPoints.length > 0) {
      this.donationTree.build(donationPoints);
    }

    donations.forEach(d => this.donationQueue.addDonation(d));

    // Build volunteer tree
    const volunteerPoints = volunteers.map(v => ({
      point: [v.location.coordinates[1], v.location.coordinates[0]],
      data: {
        id: v._id.toString(),
        name: v.name,
        role: v.role,
        rating: v.rating,
        totalClaims: v.totalClaims
      }
    }));

    if (volunteerPoints.length > 0) {
      this.volunteerTree.build(volunteerPoints);
    }
  }
}

// Singleton instance
const matchingEngine = new MatchingEngine();

module.exports = { MatchingEngine, matchingEngine };
// Standalone function exports for controllers
const insertDonationToTree = (donation) => {
  try {
    matchingEngine.addDonation(donation);
  } catch (e) {
    console.error('Error inserting donation into tree:', e);
  }
};

const emitNewDonation = (donation) => {
  try {
    const { getIO } = require('./socketManager');
    const io = getIO();
    if (io) io.emit('donation:new', donation);
  } catch (e) {}
};

const emitDonationClaimed = (donation, claimer) => {
  try {
    const { getIO } = require('./socketManager');
    const io = getIO();
    if (io) io.emit('donation:claimed', { donation, claimer });
  } catch (e) {}
};

const emitStatusUpdate = (donation, status) => {
  try {
    const { getIO } = require('./socketManager');
    const io = getIO();
    if (io) io.emit('donation:status_update', { donationId: donation._id || donation, status });
  } catch (e) {}
};

const removeDonationFromTree = (donationId) => {
  try {
    matchingEngine.removeDonation(donationId);
  } catch (e) {}
};

module.exports = {
  MatchingEngine,
  matchingEngine,
  insertDonationToTree,
  emitNewDonation,
  emitDonationClaimed,
  emitStatusUpdate,
  removeDonationFromTree
};
