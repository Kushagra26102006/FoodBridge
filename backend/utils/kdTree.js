/**
 * KD-Tree implementation for efficient nearest neighbor search
 * DSA Concept: K-Dimensional Tree for geospatial queries
 * Used to find nearest donations/volunteers based on coordinates
 */

class KDNode {
  constructor(point, data, dimension, left = null, right = null) {
    this.point = point; // [latitude, longitude]
    this.data = data;   // Associated data (donation/user info)
    this.dimension = dimension; // Which axis to split on (0 = lat, 1 = lng)
    this.left = left;
    this.right = right;
  }
}

class KDTree {
  constructor(k = 2) {
    this.root = null;
    this.k = k; // 2 dimensions: latitude, longitude
  }

  // Build tree from array of points - O(n log n)
  build(points) {
    this.root = this._buildRecursive(points, 0);
    return this;
  }

  _buildRecursive(points, depth) {
    if (points.length === 0) return null;

    const dim = depth % this.k;

    // Sort points by current dimension
    points.sort((a, b) => a.point[dim] - b.point[dim]);

    const medianIndex = Math.floor(points.length / 2);
    const node = new KDNode(
      points[medianIndex].point,
      points[medianIndex].data,
      dim
    );

    node.left = this._buildRecursive(points.slice(0, medianIndex), depth + 1);
    node.right = this._buildRecursive(points.slice(medianIndex + 1), depth + 1);

    return node;
  }

  // Insert a single point - O(log n)
  insert(point, data) {
    this.root = this._insertRecursive(this.root, point, data, 0);
  }

  _insertRecursive(node, point, data, depth) {
    if (node === null) {
      return new KDNode(point, data, depth % this.k);
    }

    const dim = depth % this.k;

    if (point[dim] < node.point[dim]) {
      node.left = this._insertRecursive(node.left, point, data, depth + 1);
    } else {
      node.right = this._insertRecursive(node.right, point, data, depth + 1);
    }

    return node;
  }

  // Find K nearest neighbors - O(n^(1-1/k) + k)
  findKNearest(targetPoint, k = 5) {
    const best = [];
    this._knnSearch(this.root, targetPoint, k, best, 0);
    return best.sort((a, b) => a.distance - b.distance);
  }

  _knnSearch(node, target, k, best, depth) {
    if (node === null) return;

    const dist = this._haversineDistance(target, node.point);

    if (best.length < k) {
      best.push({ point: node.point, data: node.data, distance: dist });
      best.sort((a, b) => b.distance - a.distance);
    } else if (dist < best[0].distance) {
      best[0] = { point: node.point, data: node.data, distance: dist };
      best.sort((a, b) => b.distance - a.distance);
    }

    const dim = depth % this.k;
    const diff = target[dim] - node.point[dim];
    const first = diff < 0 ? node.left : node.right;
    const second = diff < 0 ? node.right : node.left;

    this._knnSearch(first, target, k, best, depth + 1);

    // Check if we need to search the other subtree
    if (best.length < k || Math.abs(diff) < best[0].distance) {
      this._knnSearch(second, target, k, best, depth + 1);
    }
  }

  // Find all points within radius (in km) - O(n^(1-1/k) + m)
  findWithinRadius(targetPoint, radiusKm) {
    const results = [];
    this._rangeSearch(this.root, targetPoint, radiusKm, results, 0);
    return results.sort((a, b) => a.distance - b.distance);
  }

  _rangeSearch(node, target, radius, results, depth) {
    if (node === null) return;

    const dist = this._haversineDistance(target, node.point);

    if (dist <= radius) {
      results.push({ point: node.point, data: node.data, distance: dist });
    }

    const dim = depth % this.k;
    const diff = target[dim] - node.point[dim];

    // Convert degree difference to approximate km for pruning
    const approxDiffKm = Math.abs(diff) * 111; // ~111km per degree

    if (diff < 0 || approxDiffKm <= radius) {
      this._rangeSearch(node.left, target, radius, results, depth + 1);
    }
    if (diff >= 0 || approxDiffKm <= radius) {
      this._rangeSearch(node.right, target, radius, results, depth + 1);
    }
  }

  // Haversine formula to calculate distance between two lat/lng points
  _haversineDistance(point1, point2) {
    const R = 6371; // Earth's radius in km
    const dLat = this._toRad(point2[0] - point1[0]);
    const dLng = this._toRad(point2[1] - point1[1]);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this._toRad(point1[0])) * Math.cos(this._toRad(point2[0])) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  _toRad(degrees) {
    return degrees * (Math.PI / 180);
  }

  // Get tree size
  size() {
    return this._countNodes(this.root);
  }

  _countNodes(node) {
    if (node === null) return 0;
    return 1 + this._countNodes(node.left) + this._countNodes(node.right);
  }
}

module.exports = { KDTree };