/**
 * API Client — Connects the frontend to the Express backend.
 */
const API_BASE = '/api';

async function request(url, options = {}) {
  try {
    const res = await fetch(url, options);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Server responded with ${res.status}`);
    }
    return { ok: true, data };
  } catch (err) {
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      return { ok: false, error: 'Cannot connect to server. Make sure the backend is running.' };
    }
    return { ok: false, error: err.message };
  }
}

export const api = {
  async health() {
    return request(`${API_BASE}/health`);
  },

  async getState() {
    return request(`${API_BASE}/state`);
  },

  async uploadTender(files) {
    const form = new FormData();
    // Fixed: Matches upload.single('file') in index.js
    form.append('file', files[0]);
    return request(`${API_BASE}/tender/upload`, { method: 'POST', body: form });
  }, // Removed the extra closing brace that was here

  async extractCriteria() {
    return request(`${API_BASE}/tender/extract-criteria`, { method: 'POST' });
  },

  async getCriteria() {
    return request(`${API_BASE}/tender/criteria`);
  },

  async uploadBidder(files, bidderName) {
    const form = new FormData();
    // Check if backend expects 'files' (array) or 'file' (single)
    for (const file of files) form.append('files', file);
    form.append('bidderName', bidderName);
    return request(`${API_BASE}/bidder/upload`, { method: 'POST', body: form });
  },

  async getBidders() {
    return request(`${API_BASE}/bidders`);
  },

  async runEvaluation() {
    return request(`${API_BASE}/evaluate`, { method: 'POST' });
  },

  async getAuditLog() {
    return request(`${API_BASE}/audit`);
  },

  async clearAuditLog() {
    return request(`${API_BASE}/audit`, { method: 'DELETE' });
  },

  async resetState() {
    return request(`${API_BASE}/reset`, { method: 'POST' });
  }
};