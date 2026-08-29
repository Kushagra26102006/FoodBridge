/**
 * Priority Queue implementation using Binary Heap
 * Used for urgency-based donation matching
 * DSA Concept: Max-Heap for prioritizing most urgent donations
 */

class PriorityQueue {
  constructor(comparator = (a, b) => a.priority - b.priority) {
    this.heap = [];
    this.comparator = comparator;
  }

  size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  // Insert element - O(log n)
  enqueue(element) {
    this.heap.push(element);
    this._bubbleUp(this.heap.length - 1);
    return this;
  }

  // Remove highest priority element - O(log n)
  dequeue() {
    if (this.heap.length === 0) return null;
    
    const top = this.heap[0];
    const bottom = this.heap.pop();
    
    if (this.heap.length > 0) {
      this.heap[0] = bottom;
      this._sinkDown(0);
    }
    
    return top;
  }

  // Get all elements sorted by priority - O(n log n)
  toSortedArray() {
    const copy = new PriorityQueue(this.comparator);
    copy.heap = [...this.heap];
    const result = [];
    while (!copy.isEmpty()) {
      result.push(copy.dequeue());
    }
    return result;
  }

  // Bubble up - maintain heap property
  _bubbleUp(index) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.comparator(this.heap[index], this.heap[parentIndex]) > 0) {
        [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
        index = parentIndex;
      } else {
        break;
      }
    }
  }

  // Sink down - maintain heap property
  _sinkDown(index) {
    const length = this.heap.length;
    
    while (true) {
      let largest = index;
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;

      if (leftChild < length && this.comparator(this.heap[leftChild], this.heap[largest]) > 0) {
        largest = leftChild;
      }
      if (rightChild < length && this.comparator(this.heap[rightChild], this.heap[largest]) > 0) {
        largest = rightChild;
      }

      if (largest !== index) {
        [this.heap[index], this.heap[largest]] = [this.heap[largest], this.heap[index]];
        index = largest;
      } else {
        break;
      }
    }
  }

  // Remove element by ID - O(n)
  removeById(id) {
    const index = this.heap.findIndex(el => el.id === id);
    if (index === -1) return null;

    const removed = this.heap[index];
    const end = this.heap.pop();

    if (index < this.heap.length) {
      this.heap[index] = end;
      this._bubbleUp(index);
      this._sinkDown(index);
    }

    return removed;
  }

  // Update priority of an element - O(n + log n)
  updatePriority(id, newPriority) {
    const index = this.heap.findIndex(el => el.id === id);
    if (index === -1) return false;

    const oldPriority = this.heap[index].priority;
    this.heap[index].priority = newPriority;

    if (newPriority > oldPriority) {
      this._bubbleUp(index);
    } else {
      this._sinkDown(index);
    }
    return true;
  }
}

// Urgency Priority Queue for donations
class DonationPriorityQueue extends PriorityQueue {
  constructor() {
    // Higher urgency score = higher priority
    super((a, b) => a.priority - b.priority);
  }

  addDonation(donation) {
    this.enqueue({
      id: donation._id.toString(),
      donationId: donation._id,
      priority: donation.urgencyScore,
      title: donation.title,
      servings: donation.servings,
      expiresAt: donation.expiresAt,
      location: donation.location,
      foodType: donation.foodType,
      createdAt: donation.createdAt
    });
  }

  getMostUrgent(count = 10) {
    const sorted = this.toSortedArray();
    return sorted.slice(0, count);
  }
}

module.exports = { PriorityQueue, DonationPriorityQueue };