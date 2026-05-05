import { api } from '../api.js';

/**
 * Audit Report page — Shows real evaluation results + audit trail from the backend.
 */
export function renderReport() {
  return `
  <div class="glass-card slide-up" style="margin-bottom:20px">
    <div class="card-header">
      <h2>📑 Consolidated Evaluation Report</h2>
      <div style="display:flex;gap:8px">
        <button class="btn btn-sm btn-success" id="btn-signoff">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
          Sign Off Report
        </button>
        <button class="btn btn-sm btn-primary" id="btn-export-pdf">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export PDF
        </button>
        <button class="btn btn-sm btn-secondary" id="btn-reset" style="color:var(--red);border-color:rgba(239,68,68,0.3)">
          Reset System
        </button>
      </div>
    </div>
    <div class="card-body" id="report-meta">
      <p style="color:var(--text-muted);font-size:0.85rem">Loading report data...</p>
    </div>
  </div>

  <div class="two-col" id="report-results">
    <div class="glass-card slide-up report-section" style="animation-delay:0.05s">
      <div class="card-header"><h2 style="color:var(--green)">✓ Eligible Bidders</h2></div>
      <div class="card-body" id="report-eligible"><p style="color:var(--text-muted);font-size:0.85rem">Loading...</p></div>
    </div>
    <div class="glass-card slide-up report-section" style="animation-delay:0.08s">
      <div class="card-header"><h2 style="color:var(--red)">✗ Ineligible Bidders</h2></div>
      <div class="card-body" id="report-ineligible"><p style="color:var(--text-muted);font-size:0.85rem">Loading...</p></div>
    </div>
  </div>

  <div id="report-review-section"></div>

  <div class="glass-card slide-up" style="animation-delay:0.15s;margin-top:20px">
    <div class="card-header">
      <h2>🔒 Audit Trail</h2>
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:0.75rem;color:var(--text-muted)" id="audit-count">Loading...</span>
        <button class="btn btn-sm btn-secondary" id="btn-clear-audit" style="color:var(--red);border-color:rgba(239,68,68,0.3)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          Clear Audit Trail
        </button>
      </div>
    </div>
    <div class="card-body" style="padding:10px 22px" id="audit-log-list">
      <p style="color:var(--text-muted);font-size:0.85rem">Loading audit log...</p>
    </div>
  </div>`;
}

export async function initReport(app) {
  await app.refreshState();
  const { tender, criteria, bidders, evaluationRun } = window.appState;

  // -- Report meta --
  const now = new Date().toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
  const meta = document.getElementById('report-meta');

  if (!tender) {
    meta.innerHTML = `<p style="color:var(--amber);font-size:0.85rem">No tender uploaded. Upload and evaluate first.</p>`;
  } else {
    meta.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-bottom:20px">
        <div><span class="stat-label">Report ID</span><p style="font-size:0.85rem;margin-top:4px;font-family:var(--mono)">RPT-${(tender.id || 'UNKNOWN').replace(/\//g,'-')}</p></div>
        <div><span class="stat-label">Generated</span><p style="font-size:0.85rem;margin-top:4px">${now}</p></div>
        <div><span class="stat-label">Status</span><p style="font-size:0.85rem;margin-top:4px;color:${evaluationRun ? 'var(--green)' : 'var(--amber)'}">${evaluationRun ? 'Evaluation Complete' : 'Awaiting Evaluation'}</p></div>
      </div>`;
  }

  // -- Eligible / Ineligible / Review --
  const eligible = bidders.filter(b => b.overallStatus === 'eligible');
  const ineligible = bidders.filter(b => b.overallStatus === 'ineligible');
  const review = bidders.filter(b => b.overallStatus === 'review');

  const elContainer = document.getElementById('report-eligible');
  if (eligible.length === 0) {
    elContainer.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem">No bidders found eligible${!evaluationRun ? ' (evaluation not run yet)' : ''}.</p>`;
  } else {
    elContainer.innerHTML = eligible.map(b => {
      const sn = b.shortName || b.name.split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();
      const evals = b.evaluations || {};
      const totalPassed = Object.values(evals).filter(e => e.status === 'eligible').length;
      return `
      <div style="padding:12px 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          <div class="eval-avatar" style="width:32px;height:32px;font-size:0.7rem;border-radius:8px">${sn}</div>
          <strong>${b.name}</strong>
        </div>
        <p style="font-size:0.8rem;color:var(--text-secondary)">All mandatory criteria met. ${totalPassed}/${criteria.length} total criteria passed.</p>
        ${b.overallReason ? `<p style="font-size:0.78rem;color:var(--text-muted);margin-top:4px">${b.overallReason}</p>` : ''}
      </div>`;
    }).join('');
  }

  const inelContainer = document.getElementById('report-ineligible');
  if (ineligible.length === 0) {
    inelContainer.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem">No bidders found ineligible${!evaluationRun ? ' (evaluation not run yet)' : ''}.</p>`;
  } else {
    inelContainer.innerHTML = ineligible.map(b => {
      const sn = b.shortName || b.name.split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();
      const evals = b.evaluations || {};
      const failed = criteria.filter(c => c.mandatory && evals[c.id]?.status === 'ineligible');
      return `
      <div style="padding:12px 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          <div class="eval-avatar" style="width:32px;height:32px;font-size:0.7rem;border-radius:8px">${sn}</div>
          <strong>${b.name}</strong>
        </div>
        <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:6px">Failed ${failed.length} mandatory criteria:</p>
        ${failed.map(c => `<div style="font-size:0.78rem;padding:6px 10px;background:var(--red-bg);border-radius:6px;margin-bottom:4px;color:var(--text-secondary)">
          <strong style="color:var(--red)">${c.name}:</strong> ${evals[c.id]?.reason || 'No reason provided.'}
        </div>`).join('')}
      </div>`;
    }).join('');
  }

  // Review section
  const reviewSection = document.getElementById('report-review-section');
  if (review.length > 0) {
    reviewSection.innerHTML = `
    <div class="glass-card slide-up report-section" style="animation-delay:0.1s;margin-top:20px">
      <div class="card-header"><h2 style="color:var(--amber)">⚠ Flagged for Manual Review (${review.length})</h2></div>
      <div class="card-body">
        ${review.map(b => {
          const sn = b.shortName || b.name.split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();
          const evals = b.evaluations || {};
          const flagged = Object.entries(evals).filter(([,e]) => e.status === 'review');
          return `
        <div style="padding:16px 0;border-bottom:1px solid var(--border)">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <div class="eval-avatar" style="width:32px;height:32px;font-size:0.7rem;border-radius:8px">${sn}</div>
            <div>
              <strong>${b.name}</strong>
              <div style="font-size:0.75rem;color:var(--text-muted)">${flagged.length} criterion/criteria require manual verification</div>
            </div>
          </div>
          ${flagged.map(([cId, ev]) => {
            const crit = criteria.find(c => c.id === cId);
            return `
          <div style="padding:10px 14px;background:var(--amber-bg);border:1px solid rgba(245,158,11,0.15);border-radius:var(--radius-sm);margin-bottom:8px">
            <div style="font-weight:600;font-size:0.85rem;color:var(--amber);margin-bottom:4px">${crit?.name || cId}</div>
            <div style="font-size:0.8rem;color:var(--text-secondary);line-height:1.5">${ev.reason || 'Flagged for review.'}</div>
            <div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px">Source: ${ev.source || 'N/A'} | AI Confidence: ${ev.confidence ?? 'N/A'}%</div>
          </div>`;
          }).join('')}
        </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  // -- Audit trail (from real backend) --
  const auditRes = await api.getAuditLog();
  const auditContainer = document.getElementById('audit-log-list');
  const auditCount = document.getElementById('audit-count');

  if (auditRes.ok && auditRes.data.log.length > 0) {
    const log = auditRes.data.log;
    auditCount.textContent = `${log.length} entries`;
    auditContainer.innerHTML = log.map(entry => `
      <div class="audit-entry">
        <div class="audit-time">${entry.time}</div>
        <div class="audit-action"><strong>${entry.action}</strong>${entry.details ? ` — ${typeof entry.details === 'object' ? JSON.stringify(entry.details) : entry.details}` : ''}</div>
      </div>
    `).join('');
  } else {
    auditCount.textContent = '0 entries';
    auditContainer.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem">No audit entries yet. Actions will be logged as you use the system.</p>`;
  }

  // -- Button handlers --
  document.getElementById('btn-signoff').addEventListener('click', () => {
    app.showToast('Report signed off successfully', 'success');
  });

  document.getElementById('btn-export-pdf').addEventListener('click', () => {
    window.print();
    app.showToast('Print dialog opened for PDF export', 'info');
  });

  document.getElementById('btn-reset').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to reset the entire system? This will delete all uploaded documents, criteria, and evaluation results.')) return;
    const res = await api.resetState();
    if (res.ok) {
      app.showToast('System reset successfully', 'success');
      await app.refreshState();
      app.navigate('dashboard');
    } else {
      app.showToast(`Reset failed: ${res.error}`, 'error');
    }
  });

  document.getElementById('btn-clear-audit').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to clear the entire audit trail? This action cannot be undone.')) return;
    const res = await api.clearAuditLog();
    if (res.ok) {
      app.showToast('Audit trail cleared', 'success');
      auditCount.textContent = '0 entries';
      auditContainer.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem">No audit entries yet. Actions will be logged as you use the system.</p>`;
    } else {
      app.showToast(`Failed to clear audit trail: ${res.error}`, 'error');
    }
  });
}
