/**
 * Graph-based routing for optimal pickup path planning
 * DSA Concepts: Weighted Graph + Dijkstra's Algorithm
 * Used to find optimal route for volunteers picking up multiple donations
 */

class Graph {
  constructor() {
    this.adjacencyList = new Map();
  }

  addVertex(vertex) {
    if (!this.adjacencyList.has(vertex)) {
      this.adjacencyList.set(vertex, []);
    }
  }

  addEdge(vertex1, vertex2, weight) {
    this.adjacencyList.get(vertex1)?.push({ node: vertex2, weight });
    this.adjacencyList.get(vertex2)?.push({ node: vertex1, weight });
  }

  // Dijkstra's shortest path algorithm - O((V + E) log V)
  dijkstra(start, end) {
    const distances = {};
    const previous = {};
    const visited = new Set();
    const pq = new MinPQ();

    // Initialize
    for (const vertex of this.adjacencyList.keys()) {
      distances[vertex] = vertex === start ? 0 : Infinity;
      previous[vertex] = null;
    }

    pq.enqueue(start, 0);

    while (!pq.isEmpty()) {
      const { element: current } = pq.dequeue();

      if (current === end) {
        // Reconstruct path
        const path = [];
        let temp = end;
        while (temp !== null) {
          path.unshift(temp);
          temp = previous[temp];
        }
        return { path, distance: distances[end] };
      }

      if (visited.has(current)) continue;
      visited.add(current);

      const neighbors = this.adjacencyList.get(current) || [];
      for (const { node: neighbor, weight } of neighbors) {
        if (visited.has(neighbor)) continue;

        const newDist = distances[current] + weight;
        if (newDist < distances[neighbor]) {
          distances[neighbor] = newDist;
          previous[neighbor] = current;
          pq.enqueue(neighbor, newDist);
        }
      }
    }

    return { path: [], distance: Infinity };
  }

  // Find optimal route visiting multiple points (Greedy TSP approximation)
  findOptimalRoute(start, waypoints) {
    const unvisited = [...waypoints];
    const route = [start];
    let current = start;
    let totalDistance = 0;

    while (unvisited.length > 0) {
      let nearestIndex = -1;
      let nearestDistance = Infinity;

      for (let i = 0; i < unvisited.length; i++) {
        const { distance } = this.dijkstra(current, unvisited[i]);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = i;
        }
      }

      if (nearestIndex === -1) break;

      current = unvisited[nearestIndex];
      route.push(current);
      totalDistance += nearestDistance;
      unvisited.splice(nearestIndex, 1);
    }

    return { route, totalDistance };
  }
}

// Simple Min Priority Queue for Dijkstra
class MinPQ {
  constructor() {
    this.values = [];
  }

  enqueue(element, priority) {
    this.values.push({ element, priority });
    this._bubbleUp(this.values.length - 1);
  }

  dequeue() {
    if (this.values.length === 0) return null;
    const min = this.values[0];
    const end = this.values.pop();
    if (this.values.length > 0) {
      this.values[0] = end;
      this._sinkDown(0);
    }
    return min;
  }

  isEmpty() {
    return this.values.length === 0;
  }

  _bubbleUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.values[idx].priority < this.values[parent].priority) {
        [this.values[idx], this.values[parent]] = [this.values[parent], this.values[idx]];
        idx = parent;
      } else break;
    }
  }

  _sinkDown(idx) {
    const length = this.values.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      if (left < length && this.values[left].priority < this.values[smallest].priority) smallest = left;
      if (right < length && this.values[right].priority < this.values[smallest].priority) smallest = right;
      if (smallest !== idx) {
        [this.values[idx], this.values[smallest]] = [this.values[smallest], this.values[idx]];
        idx = smallest;
      } else break;
    }
  }
}

// Build a location graph from donation/volunteer data
function buildLocationGraph(locations) {
  const graph = new Graph();
  
  for (const loc of locations) {
    graph.addVertex(loc.id);
  }

  // Connect all locations with haversine distances
  for (let i = 0; i < locations.length; i++) {
    for (let j = i + 1; j < locations.length; j++) {
      const dist = haversineDistance(
        locations[i].coordinates,
        locations[j].coordinates
      );
      graph.addEdge(locations[i].id, locations[j].id, dist);
    }
  }

  return graph;
}

function haversineDistance(coord1, coord2) {
  const R = 6371;
  const dLat = (coord2[0] - coord1[0]) * Math.PI / 180;
  const dLng = (coord2[1] - coord1[1]) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(coord1[0] * Math.PI / 180) * Math.cos(coord2[0] * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = { Graph, buildLocationGraph, haversineDistance };