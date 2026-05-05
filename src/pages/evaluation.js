import { api } from '../api.js';

/**
 * Evaluation page — Runs real AI evaluation and shows results.
 */
export function renderEvaluation() {
  return `
  <div class="glass-card slide-up" style="margin-bottom:20px">
    <div class="card-header">
      <h2>🤖 AI Evaluation Engine</h2>
      <div style="display:flex;gap:8px">
        <button class="btn btn-sm btn-primary" id="btn-run-eval">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Run AI Evaluation
        </button>
        <button class="btn btn-sm btn-secondary" onclick="window.app.navigate('report')">Export Report →</button>
      </div>
    </div>
    <div class="card-body" style="padding:12px 22px" id="eval-summary-bar">
      <p style="color:var(--text-muted);font-size:0.8rem">Loading evaluation state...</p>
    </div>
  </div>

  <div id="eval-list">
    <p style="padding:12px;color:var(--text-muted);font-size:0.85rem" id="eval-list-empty">Loading...</p>
  </div>`;
}

export async function initEvaluation(app) {
  const btnRunEval = document.getElementById('btn-run-eval');

  // Load current state
  await app.refreshState();
  const { criteria, bidders, evaluationRun, tender } = window.appState;

  // Summary bar
  const summaryBar = document.getElementById('eval-summary-bar');
  if (!tender) {
    summaryBar.innerHTML = `<p style="color:var(--amber);font-size:0.8rem">⚠ No tender uploaded. <a href="#" onclick="event.preventDefault();window.app.navigate('tender')" style="color:var(--accent-light)">Upload a tender first</a>.</p>`;
    btnRunEval.disabled = true;
  } else if (criteria.length === 0) {
    summaryBar.innerHTML = `<p style="color:var(--amber);font-size:0.8rem">⚠ No criteria extracted. <a href="#" onclick="event.preventDefault();window.app.navigate('tender')" style="color:var(--accent-light)">Extract criteria first</a>.</p>`;
    btnRunEval.disabled = true;
  } else if (bidders.length === 0) {
    summaryBar.innerHTML = `<p style="color:var(--amber);font-size:0.8rem">⚠ No bidders uploaded. <a href="#" onclick="event.preventDefault();window.app.navigate('bidders')" style="color:var(--accent-light)">Upload bidder submissions first</a>.</p>`;
    btnRunEval.disabled = true;
  } else {
    const totalEvals = bidders.length * criteria.length;
    summaryBar.innerHTML = `
      <div style="display:flex;gap:20px;font-size:0.8rem;color:var(--text-secondary)">
        <span>Tender: <strong style="color:var(--text-primary)">${tender.id || tender.name || 'Unknown'}</strong></span>
        <span>Criteria: <strong style="color:var(--text-primary)">${criteria.length}</strong></span>
        <span>Bidders: <strong style="color:var(--text-primary)">${bidders.length}</strong></span>
        <span>Total Evaluations: <strong style="color:var(--text-primary)">${totalEvals}</strong></span>
        <span>Status: <strong style="color:${evaluationRun ? 'var(--green)' : 'var(--amber)'}">${evaluationRun ? 'Completed ✓' : 'Pending'}</strong></span>
      </div>`;
    btnRunEval.disabled = false;
    btnRunEval.textContent = evaluationRun ? '↻ Re-run AI Evaluation' : '▶ Run AI Evaluation';
  }

  // Run evaluation button
  btnRunEval.addEventListener('click', async () => {
    const progress = await app.showProcessing(
      'Running AI evaluation...',
      `Evaluating ${bidders.length} bidders against ${criteria.length} criteria with Gemini AI`,
      3000
    );

    const res = await api.runEvaluation();
    if (res.ok) {
      progress.done();
      const s = res.data.summary;
      app.showToast(`Evaluation complete — ${s.eligible} Eligible, ${s.ineligible} Ineligible, ${s.review} Review`, 'success');
      await app.refreshState();
      renderEvalResults();
    } else {
      progress.fail();
      app.showToast(`Evaluation failed: ${res.error}`, 'error');
    }
  });

  // Render existing results
  renderEvalResults();
}

function renderEvalResults() {
  const container = document.getElementById('eval-list');
  const { criteria, bidders, evaluationRun } = window.appState;

  if (bidders.length === 0) {
    container.innerHTML = `<p style="padding:12px;color:var(--text-muted);font-size:0.85rem">No bidders to evaluate.</p>`;
    return;
  }

  if (!evaluationRun) {
    container.innerHTML = `
      <div class="glass-card" style="padding:32px;text-align:center">
        <p style="font-size:1.1rem;font-weight:600;margin-bottom:8px">Evaluation Not Yet Run</p>
        <p style="color:var(--text-secondary);font-size:0.85rem">Click "Run AI Evaluation" above to evaluate all ${bidders.length} bidders against the ${criteria.length} extracted criteria.</p>
      </div>`;
    return;
  }

  container.innerHTML = bidders.map((b, bIdx) => {
    const sn = b.shortName || b.name.split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();
    const evals = b.evaluations || {};
    const mandCriteria = criteria.filter(c => c.mandatory);
    const mandMet = mandCriteria.filter(c => evals[c.id]?.status === 'eligible').length;
    const status = b.overallStatus || 'pending';
    const statusBadge = status === 'eligible' ? 'badge-eligible' : status === 'ineligible' ? 'badge-ineligible' : status === 'review' ? 'badge-review' : 'badge-processing';
    const statusLabel = status === 'eligible' ? '✓ ELIGIBLE' : status === 'ineligible' ? '✗ INELIGIBLE' : status === 'review' ? '⚠ NEEDS REVIEW' : '◌ PENDING';

    return `
    <div class="glass-card eval-card slide-up" style="animation-delay:${0.05 + bIdx * 0.06}s" id="eval-${b.id}">
      <div class="eval-header" onclick="document.getElementById('detail-${b.id}').classList.toggle('open');this.querySelector('.chevron').classList.toggle('rotated')">
        <div class="eval-bidder-info">
          <div class="eval-avatar">${sn}</div>
          <div>
            <div class="eval-name">${b.name}</div>
            <div class="eval-company">${b.id} • Mandatory criteria met: ${mandMet}/${mandCriteria.length}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <span class="badge ${statusBadge}">${statusLabel}</span>
          <svg class="chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" style="transition:transform 0.3s ease"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
      </div>
      <div class="eval-detail" id="detail-${b.id}">
        <div style="padding:12px 16px;background:var(--bg-glass);border-radius:var(--radius-sm);margin-bottom:12px">
          <div class="verdict-row" style="font-weight:600;font-size:0.7rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted)">
            <div>Criterion</div><div>Status</div><div>Extracted Value</div><div>Explanation & Source</div>
          </div>
        </div>
        ${criteria.map(c => {
          const ev = evals[c.id];
          if (!ev) return `<div class="verdict-row"><div class="verdict-criterion">${c.name}</div><div><span class="badge badge-processing">No Data</span></div><div>—</div><div style="font-size:0.78rem;color:var(--text-muted)">Not evaluated</div></div>`;
          const stBadge = ev.status === 'eligible' ? 'badge-eligible' : ev.status === 'ineligible' ? 'badge-ineligible' : 'badge-review';
          const stLabel = ev.status === 'eligible' ? '✓ Pass' : ev.status === 'ineligible' ? '✗ Fail' : '⚠ Review';
          return `
        <div class="verdict-row">
          <div class="verdict-criterion">
            ${c.name}
            <span class="badge ${c.mandatory ? 'badge-mandatory' : 'badge-optional'}" style="margin-left:6px;font-size:0.6rem">${c.mandatory ? 'M' : 'O'}</span>
          </div>
          <div><span class="badge ${stBadge}">${stLabel}</span></div>
          <div class="verdict-value">${ev.value || '—'}</div>
          <div class="verdict-reason">
            ${ev.reason || 'No explanation provided.'}
            ${ev.source ? `<div style="margin-top:4px;font-size:0.72rem;color:var(--text-muted)">📎 Source: ${ev.source}</div>` : ''}
            ${ev.confidence !== undefined ? `
            <div class="confidence-meter ${ev.confidence >= 80 ? 'conf-high' : ev.confidence >= 60 ? 'conf-med' : 'conf-low'}" style="margin-top:6px">
              <div class="conf-bar"><div class="conf-fill" style="width:${ev.confidence}%"></div></div>
              <span class="conf-label">${ev.confidence}%</span>
            </div>` : ''}
          </div>
        </div>`;
        }).join('')}
        
        ${b.overallReason ? `
        <div style="margin-top:12px;padding:12px 16px;background:var(--bg-glass);border-radius:var(--radius-sm);font-size:0.82rem;color:var(--text-secondary);line-height:1.5">
          <strong style="color:var(--text-primary)">Overall Reason:</strong> ${b.overallReason}
        </div>` : ''}

        ${status === 'review' ? `
        <div style="margin-top:16px;padding:14px 18px;background:var(--amber-bg);border:1px solid rgba(245,158,11,0.2);border-radius:var(--radius-sm)">
          <div style="font-weight:600;color:var(--amber);margin-bottom:6px">⚠ Manual Review Required</div>
          <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.5">
            This bidder has one or more criteria with low-confidence or ambiguous results. A procurement officer must review the flagged items.
          </div>
        </div>` : ''}
        
        ${status === 'ineligible' ? `
        <div style="margin-top:16px;padding:14px 18px;background:var(--red-bg);border:1px solid rgba(239,68,68,0.2);border-radius:var(--radius-sm)">
          <div style="font-weight:600;color:var(--red);margin-bottom:6px">✗ Bidder Ineligible</div>
          <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.5">
            This bidder has failed one or more mandatory criteria with high confidence. See details above.
          </div>
        </div>` : ''}
      </div>
    </div>`;
  }).join('');
}
