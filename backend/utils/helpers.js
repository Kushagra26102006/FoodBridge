const { haversineDistance } = require('./graphRouter');

const calculateUrgencyScore = (donation) => {
  if (!donation) return 50;
  const now = Date.now();
  const expiresAt = new Date(donation.expiresAt).getTime();
  const hoursLeft = Math.max(0, (expiresAt - now) / (1000 * 60 * 60));

  let score = 50;
  if (hoursLeft <= 2) score += 40;
  else if (hoursLeft <= 4) score += 25;
  else if (hoursLeft <= 8) score += 10;

  if (donation.urgencyLevel === 'critical') score += 20;
  else if (donation.urgencyLevel === 'high') score += 15;
  else if (donation.urgencyLevel === 'medium') score += 5;

  return Math.min(100, score);
};

module.exports = {
  haversineDistance,
  calculateUrgencyScore
};
