import { api } from '../api.js';

/**
 * Dashboard — Shows live system state from the backend.
 * Renders a shell first, then populates with real data from /api/state.
 */
export function renderDashboard() {
  return `
  <div class="stats-grid slide-up" id="dash-stats">
    <div class="glass-card stat-card">
      <div class="stat-label">Active Tender</div>
      <div class="stat-value" id="dash-tender-count">—</div>
      <div class="stat-sub" id="dash-tender-id">Loading...</div>
    </div>
    <div class="glass-card stat-card green">
      <div class="stat-label">Eligible Bidders</div>
      <div class="stat-value" id="dash-eligible">—</div>
      <div class="stat-sub">Passed all mandatory criteria</div>
    </div>
    <div class="glass-card stat-card red">
      <div class="stat-label">Ineligible Bidders</div>
      <div class="stat-value" id="dash-ineligible">—</div>
      <div class="stat-sub">Failed one or more criteria</div>
    </div>
    <div class="glass-card stat-card amber">
      <div class="stat-label">Needs Manual Review</div>
      <div class="stat-value" id="dash-review">—</div>
      <div class="stat-sub">Ambiguous / low-confidence results</div>
    </div>
  </div>

  <div class="two-col">
    <div class="glass-card slide-up" style="animation-delay:0.1s">
      <div class="card-header">
        <h2>📋 Current Tender</h2>
        <span class="badge badge-processing" id="dash-tender-badge">Loading</span>
      </div>
      <div class="card-body" id="dash-tender-detail">
        <p style="color:var(--text-muted);font-size:0.85rem">Fetching tender data from server...</p>
      </div>
    </div>

    <div class="glass-card slide-up" style="animation-delay:0.15s">
      <div class="card-header">
        <h2>📊 Evaluation Summary</h2>
      </div>
      <div class="card-body" id="dash-eval-summary">
        <p style="color:var(--text-muted);font-size:0.85rem">Loading evaluation data...</p>
      </div>
    </div>
  </div>

  <div class="glass-card slide-up" style="animation-delay:0.2s;margin-top:20px">
    <div class="card-header">
      <h2>🏢 Bidder Overview</h2>
      <button class="btn btn-sm btn-secondary" onclick="window.app.navigate('evaluation')">View Full Evaluation →</button>
    </div>
    <div class="card-body" style="padding:0" id="dash-bidder-table">
      <p style="padding:22px;color:var(--text-muted);font-size:0.85rem">Loading bidder data...</p>
    </div>
  </div>`;
}

export async function initDashboard() {
  // Refresh state from backend
  await window.app.refreshState();
  const { tender, criteria, bidders, evaluationRun, serverOnline } = window.appState;

  // -- Stats row --
  document.getElementById('dash-tender-count').textContent = tender ? '1' : '0';
  document.getElementById('dash-tender-id').textContent = tender ? (tender.id || tender.name) : 'No tender uploaded';

  const eligible = bidders.filter(b => b.overallStatus === 'eligible').length;
  const ineligible = bidders.filter(b => b.overallStatus === 'ineligible').length;
  const review = bidders.filter(b => b.overallStatus === 'review').length;

  document.getElementById('dash-eligible').textContent = eligible;
  document.getElementById('dash-ineligible').textContent = ineligible;
  document.getElementById('dash-review').textContent = review;

  // -- Tender detail --
  const badge = document.getElementById('dash-tender-badge');
  const detail = document.getElementById('dash-tender-detail');

  if (!serverOnline) {
    badge.textContent = 'Offline';
    badge.className = 'badge badge-ineligible';
    detail.innerHTML = `<p style="color:var(--red);font-size:0.85rem">⚠ Cannot connect to the backend server. Make sure to start it with: <code style="font-size:0.8rem">node server/index.js</code></p>`;
  } else if (!tender) {
    badge.textContent = 'No Tender';
    badge.className = 'badge';
    badge.style.cssText = 'background:var(--bg-glass);border:1px solid var(--border);color:var(--text-muted)';
    detail.innerHTML = `
      <p style="font-size:0.85rem;margin-bottom:12px">No tender document has been uploaded yet.</p>
      <button class="btn btn-primary" onclick="window.app.navigate('tender')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        Upload Tender Document
      </button>`;
  } else {
    badge.textContent = 'Active';
    badge.className = 'badge badge-processing';
    const docCount = (tender.documents || []).length;
    detail.innerHTML = `
      <p style="font-weight:600;margin-bottom:8px">${tender.id || tender.name || 'Uploaded Tender'}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px">
        <div><span class="stat-label">Documents</span><p style="font-size:0.85rem;margin-top:4px">${docCount} file(s) uploaded</p></div>
        <div><span class="stat-label">Criteria Extracted</span><p style="font-size:0.85rem;margin-top:4px">${criteria.length} (${criteria.filter(c=>c.mandatory).length} mandatory)</p></div>
        <div><span class="stat-label">Total Bidders</span><p style="font-size:0.85rem;margin-top:4px">${bidders.length}</p></div>
        <div><span class="stat-label">Evaluation</span><p style="font-size:0.85rem;margin-top:4px;color:${evaluationRun ? 'var(--green)' : 'var(--amber)'}">${evaluationRun ? 'Completed ✓' : 'Not yet run'}</p></div>
      </div>`;
  }

  // -- Evaluation summary --
  const evalSummary = document.getElementById('dash-eval-summary');
  if (bidders.length === 0) {
    evalSummary.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem">No bidders uploaded yet. Go to <a href="#" onclick="event.preventDefault();window.app.navigate('bidders')" style="color:var(--accent-light)">Bidder Submissions</a> to start.</p>`;
  } else {
    const total = bidders.length;
    const totalDocs = bidders.reduce((s, b) => s + (b.documents ? b.documents.length : 0), 0);
    evalSummary.innerHTML = `
      <div style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span style="font-size:0.8rem">Eligible</span>
          <span style="font-size:0.8rem;color:var(--green)">${eligible}/${total}</span>
        </div>
        <div class="progress-bar"><div class="progress-fill green" style="width:${total ? (eligible/total)*100 : 0}%"></div></div>
      </div>
      <div style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span style="font-size:0.8rem">Ineligible</span>
          <span style="font-size:0.8rem;color:var(--red)">${ineligible}/${total}</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${total ? (ineligible/total)*100 : 0}%;background:linear-gradient(90deg,var(--red),#f87171)"></div></div>
      </div>
      <div style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span style="font-size:0.8rem">Manual Review</span>
          <span style="font-size:0.8rem;color:var(--amber)">${review}/${total}</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${total ? (review/total)*100 : 0}%;background:linear-gradient(90deg,var(--amber),#fbbf24)"></div></div>
      </div>
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
        <span class="stat-label">Documents Processed</span>
        <p style="font-size:1.3rem;font-weight:700;margin-top:4px">${totalDocs} <span style="font-size:0.8rem;color:var(--text-secondary);font-weight:400">across ${total} bidders</span></p>
      </div>`;
  }

  // -- Bidder table --
  const bidderTable = document.getElementById('dash-bidder-table');
  if (bidders.length === 0) {
    bidderTable.innerHTML = `<p style="padding:22px;color:var(--text-muted);font-size:0.85rem">No bidders uploaded yet.</p>`;
  } else {
    bidderTable.innerHTML = `
      <table class="data-table">
        <thead><tr>
          <th>Bidder</th><th>Documents</th><th>Status</th>
        </tr></thead>
        <tbody>
          ${bidders.map(b => {
            const status = b.overallStatus;
            const statusBadge = status === 'eligible' ? 'badge-eligible' : status === 'ineligible' ? 'badge-ineligible' : status === 'review' ? 'badge-review' : 'badge-processing';
            const statusLabel = status === 'eligible' ? '✓ Eligible' : status === 'ineligible' ? '✗ Ineligible' : status === 'review' ? '⚠ Review' : '◌ Pending';
            const sn = b.shortName || b.name.split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();
            return `<tr>
              <td><div style="display:flex;align-items:center;gap:10px">
                <div class="eval-avatar">${sn}</div>
                <div><div style="font-weight:600">${b.name}</div><div style="font-size:0.75rem;color:var(--text-muted)">${b.id}</div></div>
              </div></td>
              <td>${b.documents ? b.documents.length : 0} files</td>
              <td><span class="badge ${statusBadge}">${statusLabel}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  }
}
