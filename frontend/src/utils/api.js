const API_URL = process.env.REACT_APP_API_URL || 'https://foodbridge-1-mmv4.onrender.com/api';

class ApiService {
  constructor() {
    this.baseURL = API_URL;
  }

  getToken() {
    return localStorage.getItem('foodbridge_token');
  }

  getHeaders(isFormData = false) {
    const headers = {};
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      ...options,
      headers: this.getHeaders(options.isFormData),
    };

    if (options.isFormData) {
      delete config.headers['Content-Type'];
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // Auth
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async getMe() {
    return this.request('/auth/me');
  }

  async updateProfile(profileData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Donations
  async getDonations(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/donations?${queryString}`);
  }

  async getDonation(id) {
    return this.request(`/donations/${id}`);
  }

  async createDonation(formData) {
    return this.request('/donations', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  }

  async getMyDonations() {
    return this.request('/donations/my');
  }

  async getMyClaims() {
    return this.request('/claims/my');
  }

  async updateDonationStatus(id, status) {
    return this.request(`/donations/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async getMapMarkers() {
    return this.request('/donations/map/markers');
  }

  // Claims
  async claimDonation(claimData) {
    return this.request('/claims', {
      method: 'POST',
      body: JSON.stringify(claimData),
    });
  }

  async updateClaimStatus(claimId, status, completionNotes = '') {
    return this.request(`/claims/${claimId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, completionNotes }),
    });
  }

  // Notifications
  async getNotifications(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/notifications?${queryString}`);
  }

  async markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, { method: 'PUT' });
  }

  async markAllNotificationsRead() {
    return this.request('/notifications/read-all', { method: 'PUT' });
  }

  // Stats
  async getStats() {
    return this.request('/stats');
  }

  async getMyStats() {
    return this.request('/stats/me');
  }

  // Feedback System
  async createFeedback(feedbackData) {
    return this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackData),
    });
  }

  async getUserFeedback(userId) {
    return this.request(`/feedback/user/${userId}`);
  }

  async getDonationFeedback(donationId) {
    return this.request(`/feedback/donation/${donationId}`);
  }

  // Fines & Penalty System (Razorpay)
  async getFineStatus() {
    return this.request('/fines/status');
  }

  async createFineOrder() {
    return this.request('/fines/pay', {
      method: 'POST'
    });
  }

  async verifyFinePayment(paymentVerificationData) {
    return this.request('/fines/verify', {
      method: 'POST',
      body: JSON.stringify(paymentVerificationData),
    });
  }

  // AI Chatbot (Groq API)
  async aiChat(message, history = []) {
    return this.request('/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    });
  }

  async getAISuggestions(data) {
    return this.request('/ai/suggestions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAIAnalytics() {
    return this.request('/ai/analytics');
  }

  // Live Orders Scroller
  async getLiveOrders() {
    return this.request('/live-orders');
  }

  // Frequent NGOs
  async getFrequentNGOs() {
    return this.request('/frequent-ngos');
  }

  // Booking Confirmation Email
  async sendBookingEmail(emailData) {
    return this.request('/send-booking-email', {
      method: 'POST',
      body: JSON.stringify(emailData),
    });
  }
}

const api = new ApiService();
export default api;
