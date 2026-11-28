/**
 * Unified API Client for Flask REST Backend
 * Handles JWT Bearer authentication, JSON serialization, and error normalization.
 */

const API_BASE = '/api';
const TOKEN_KEY = 'job_targeter_token';

class ApiService {
  constructor() {
    this.token = localStorage.getItem(TOKEN_KEY) || null;
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  getToken() {
    return this.token || localStorage.getItem(TOKEN_KEY);
  }

  getHeaders(customHeaders = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...customHeaders
    };
    const activeToken = this.getToken();
    if (activeToken) {
      headers['Authorization'] = `Bearer ${activeToken}`;
    }
    return headers;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = this.getHeaders(options.headers);

    try {
      const response = await fetch(url, { ...options, headers });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const message = errorData.error || `HTTP error ${response.status}`;
        throw new Error(message);
      }
      return await response.json();
    } catch (err) {
      console.warn(`[API] Endpoint ${endpoint} failed: ${err.message}`);
      throw err;
    }
  }

  // --- Auth Endpoints ---

  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(name, email, password) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  }

  async getCurrentUser() {
    return this.request('/auth/me', {
      method: 'GET'
    });
  }

  // --- Resumes Endpoints ---

  async getResumes() {
    return this.request('/resumes');
  }

  async uploadResume(formDataOrJson) {
    if (formDataOrJson instanceof FormData) {
      const headers = {};
      const activeToken = this.getToken();
      if (activeToken) {
        headers['Authorization'] = `Bearer ${activeToken}`;
      }
      const response = await fetch(`${API_BASE}/resumes/upload`, {
        method: 'POST',
        headers,
        body: formDataOrJson,
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload error ${response.status}`);
      }
      return await response.json();
    }

    return this.request('/resumes/upload', {
      method: 'POST',
      body: JSON.stringify(formDataOrJson),
    });
  }

  async setPrimaryResume(resumeId) {
    return this.request(`/resumes/${resumeId}/primary`, {
      method: 'PUT',
    });
  }

  async updateResume(resumeId, updates) {
    return this.request(`/resumes/${resumeId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async restoreResume(resumeId) {
    return this.request(`/resumes/${resumeId}/restore`, {
      method: 'POST',
    });
  }

  async deleteResume(resumeId) {
    return this.request(`/resumes/${resumeId}`, {
      method: 'DELETE',
    });
  }

  // --- Preferences Endpoints ---

  async getPreferences(userId = '') {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    return this.request(`/preferences${query}`);
  }

  async updatePreferences(prefs) {
    return this.request('/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  }

  // --- Jobs Endpoints ---

  async getJobs(userId = '') {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    return this.request(`/jobs${query}`);
  }

  async searchJobs(query = '', city = 'India', limit = 15, userId = '', resumeId = '', yoe = null) {
    return this.request('/jobs/search', {
      method: 'POST',
      body: JSON.stringify({
        query: query.trim(),
        city: city || 'India',
        limit,
        user_id: userId,
        resume_id: resumeId,
        yoe
      }),
    });
  }

  // --- Health Check ---

  async checkHealth() {
    return this.request('/health');
  }
}

export const api = new ApiService();
