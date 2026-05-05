import './style.css';
import { api } from './src/api.js';
import { renderDashboard, initDashboard } from './src/pages/dashboard.js';
import { renderTender, initTender } from './src/pages/tender.js';
import { renderBidders, initBidders } from './src/pages/bidders.js';
import { renderEvaluation, initEvaluation } from './src/pages/evaluation.js';
import { renderReport, initReport } from './src/pages/report.js';

const pages = {
  dashboard:  { title: 'Dashboard',          render: renderDashboard,  init: initDashboard },
  tender:     { title: 'Tender Analysis',     render: renderTender,     init: initTender },
  bidders:    { title: 'Bidder Submissions',  render: renderBidders,    init: initBidders },
  evaluation: { title: 'Evaluation Results',  render: renderEvaluation, init: initEvaluation },
  report:     { title: 'Audit Report',        render: renderReport,     init: initReport },
};

/**
 * Global app state — populated from the backend via /api/state.
 * Every page reads from this, and mutations go through the API
 * then refresh the local cache.
 */
window.appState = {
  tender: null,
  criteria: [],
  bidders: [],
  evaluationRun: false,
  serverOnline: false,
  aiOnline: false,
};

const app = {
  currentPage: 'dashboard',

  /** Fetch the full state from the backend and update window.appState */
  async refreshState() {
    const res = await api.getState();
    if (res.ok) {
      window.appState.tender = res.data.tender;
      window.appState.criteria = res.data.criteria;
      window.appState.bidders = res.data.bidders;
      window.appState.evaluationRun = res.data.evaluationRun;
      window.appState.serverOnline = true;
    } else {
      window.appState.serverOnline = false;
    }
  },

  /** Check the backend health endpoint */
  async checkHealth() {
    const res = await api.health();
    if (res.ok) {
      window.appState.serverOnline = true;
      window.appState.aiOnline = res.data.ai?.ok ?? false;
      this.updateStatusIndicator(true, window.appState.aiOnline);
    } else {
      window.appState.serverOnline = false;
      window.appState.aiOnline = false;
      this.updateStatusIndicator(false, false);
    }
  },

  updateStatusIndicator(serverOk, aiOk) {
    const dot = document.querySelector('.status-dot');
    const label = document.querySelector('.sidebar-footer .status-indicator span:last-child');
    if (!dot || !label) return;

    if (!serverOk) {
      dot.style.background = 'var(--red)';
      dot.style.boxShadow = '0 0 8px var(--red)';
      label.textContent = 'Server Offline';
    } else if (!aiOk) {
      dot.style.background = 'var(--amber)';
      dot.style.boxShadow = '0 0 8px var(--amber)';
      label.textContent = 'AI Not Configured';
    } else {
      dot.style.background = 'var(--green)';
      dot.style.boxShadow = '0 0 8px var(--green)';
      label.textContent = 'System Operational';
    }
  },

  async navigate(page) {
    if (!pages[page]) return;
    this.currentPage = page;

    // Update nav
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.page === page);
    });

    // Update header
    document.getElementById('page-title').textContent = pages[page].title;

    // Render the shell first
    const container = document.getElementById('page-container');
    container.innerHTML = pages[page].render();

    // Then run async init (data loading, event binding)
    if (pages[page].init) {
      await pages[page].init(this);
    }

    // Scroll to top
    container.scrollTo(0, 0);
  },

  showProcessing(title, subtitle, minDuration) {
    return new Promise((resolve) => {
      let overlay = document.getElementById('processing-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'processing-overlay';
        overlay.className = 'processing-overlay';
        overlay.innerHTML = `<div class="processing-card">
          <div class="spinner"></div>
          <div class="processing-text"></div>
          <div class="processing-sub"></div>
          <div class="progress-bar" style="margin-top:20px"><div class="progress-fill" style="width:0%"></div></div>
        </div>`;
        document.body.appendChild(overlay);
      }
      overlay.querySelector('.processing-text').textContent = title;
      overlay.querySelector('.processing-sub').textContent = subtitle;
      overlay.classList.add('active');

      const fill = overlay.querySelector('.progress-fill');
      fill.style.transition = 'none';
      fill.style.width = '0%';

      // Animate to 90% over the minDuration — the remaining 10% fills when resolve callback fires
      requestAnimationFrame(() => {
        fill.style.transition = `width ${minDuration || 2000}ms ease`;
        fill.style.width = '90%';
      });

      const started = Date.now();

      resolve({
        /** Call this when the async operation finishes */
        done() {
          const elapsed = Date.now() - started;
          const remaining = Math.max(0, (minDuration || 2000) - elapsed);
          fill.style.transition = `width ${Math.min(remaining, 400)}ms ease`;
          fill.style.width = '100%';
          setTimeout(() => {
            overlay.classList.remove('active');
            fill.style.transition = 'none';
          }, Math.min(remaining, 400) + 200);
        },
        /** Call this if the operation fails */
        fail() {
          overlay.classList.remove('active');
          fill.style.transition = 'none';
        },
        /** Update the subtitle text while processing */
        update(text) {
          overlay.querySelector('.processing-sub').textContent = text;
        }
      });
    });
  },

  showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: '✓', info: 'ℹ', warn: '⚠', error: '✗' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span> ${message}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  },

  async init() {
    // Bind navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.navigate(btn.dataset.page);
      });
    });

    // Add chevron rotation style
    const style = document.createElement('style');
    style.textContent = '.chevron.rotated { transform: rotate(180deg); }';
    document.head.appendChild(style);

    // Check server health
    await this.checkHealth();

    // Load initial state from backend
    await this.refreshState();

    // Render initial page
    this.navigate('dashboard');
  }
};

window.app = app;
document.addEventListener('DOMContentLoaded', () => app.init());
