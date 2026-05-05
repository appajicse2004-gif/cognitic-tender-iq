import { api } from '../api.js';

/**
 * Tender Analysis page — Real file upload + AI criteria extraction.
 */
export function renderTender() {
  return `
  <div class="two-col">
    <div class="full-width glass-card slide-up">
      <div class="card-header">
        <h2>📄 Upload Tender Document</h2>
      </div>
      <div class="card-body">
        <div class="upload-zone" id="tender-upload-zone">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <p>Drop your tender document here, or <strong style="color:var(--accent-light)">click to browse</strong></p>
          <p class="upload-hint">Supports PDF, DOCX, scanned images (JPG, PNG) — Max 50MB</p>
        </div>
        <input type="file" id="tender-file-input" multiple accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.tiff,.tif,.bmp,.webp,.txt" style="display:none">
        <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap" id="tender-file-chips"></div>
        <div style="margin-top:16px;display:flex;gap:10px">
          <button class="btn btn-primary" id="btn-upload-tender" disabled>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            Upload & Parse
          </button>
          <button class="btn btn-primary" id="btn-extract-criteria" disabled>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            Extract Criteria with AI
          </button>
        </div>
      </div>
    </div>

    <div class="full-width glass-card slide-up" style="animation-delay:0.1s">
      <div class="card-header">
        <h2>📋 Extracted Eligibility Criteria</h2>
        <div style="display:flex;gap:8px" id="criteria-badges"></div>
      </div>
      <div class="card-body" style="padding:0" id="criteria-list">
        <p style="padding:22px;color:var(--text-muted);font-size:0.85rem">No criteria extracted yet. Upload a tender document and click "Extract Criteria with AI".</p>
      </div>
    </div>
  </div>

  <div class="glass-card slide-up" style="animation-delay:0.15s;margin-top:20px" id="extraction-details-card" hidden>
    <div class="card-header">
      <h2>🔍 AI Extraction Details</h2>
    </div>
    <div class="card-body" id="extraction-details"></div>
  </div>`;
}

export async function initTender(app) {
  const fileInput = document.getElementById('tender-file-input');
  const uploadZone = document.getElementById('tender-upload-zone');
  const chipContainer = document.getElementById('tender-file-chips');
  const btnUpload = document.getElementById('btn-upload-tender');
  const btnExtract = document.getElementById('btn-extract-criteria');
  let selectedFiles = [];

  // Open file dialog on zone click
  uploadZone.addEventListener('click', () => fileInput.click());

  // Drag-and-drop
  ['dragenter', 'dragover'].forEach(ev => {
    uploadZone.addEventListener(ev, e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
  });
  ['dragleave', 'drop'].forEach(ev => {
    uploadZone.addEventListener(ev, e => { e.preventDefault(); uploadZone.classList.remove('drag-over'); });
  });
  uploadZone.addEventListener('drop', e => {
    if (e.dataTransfer.files.length) {
      selectedFiles = Array.from(e.dataTransfer.files);
      renderFileChips();
    }
  });

  // File input change
  fileInput.addEventListener('change', () => {
    selectedFiles = Array.from(fileInput.files);
    renderFileChips();
  });

  function renderFileChips() {
    chipContainer.innerHTML = selectedFiles.map((f, i) => `
      <div class="file-chip">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-light)" stroke-width="2" width="14" height="14"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
        ${f.name} <span style="color:var(--text-muted);font-size:0.7rem">(${(f.size/1024/1024).toFixed(1)} MB)</span>
        <span class="remove" data-idx="${i}">✕</span>
      </div>
    `).join('');
    btnUpload.disabled = selectedFiles.length === 0;

    // Remove handlers
    chipContainer.querySelectorAll('.remove').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        selectedFiles.splice(+btn.dataset.idx, 1);
        renderFileChips();
      });
    });
  }

  // Upload button
  btnUpload.addEventListener('click', async () => {
    if (selectedFiles.length === 0) return;
    const progress = await app.showProcessing(
      'Uploading & parsing tender document...',
      `Processing ${selectedFiles.length} file(s) — extracting text via PDF parser / OCR`,
      1500
    );

    const res = await api.uploadTender(selectedFiles);
    if (res.ok) {
      progress.done();
      const docs = res.data.tender.documents || [];
      app.showToast(`Tender uploaded — ${docs.length} document(s) parsed`, 'success');
      await app.refreshState();
      btnExtract.disabled = false;

      // Show uploaded doc info
      renderTenderDocs(docs);
      selectedFiles = [];
      renderFileChips();
    } else {
      progress.fail();
      app.showToast(`Upload failed: ${res.error}`, 'error');
    }
  });

  // Extract criteria button
  btnExtract.addEventListener('click', async () => {
    const progress = await app.showProcessing(
      'Extracting eligibility criteria...',
      'AI is analyzing the tender document using multi-pass LLM extraction',
      2000
    );

    const res = await api.extractCriteria();
    if (res.ok) {
      progress.done();
      const count = res.data.criteria.length;
      const mandatory = res.data.criteria.filter(c => c.mandatory).length;
      app.showToast(`${count} criteria extracted (${mandatory} mandatory, ${count - mandatory} optional)`, 'success');
      await app.refreshState();
      renderCriteria(res.data.criteria);
    } else {
      progress.fail();
      app.showToast(`Extraction failed: ${res.error}`, 'error');
    }
  });

  // Load existing state
  await app.refreshState();
  const { tender, criteria } = window.appState;

  if (tender) {
    btnExtract.disabled = false;
    if (tender.documents && tender.documents.length > 0) {
      renderTenderDocs(tender.documents);
    }
  }

  if (criteria.length > 0) {
    renderCriteria(criteria);
  }
}

function renderTenderDocs(docs) {
  const chipContainer = document.getElementById('tender-file-chips');
  if (!docs || docs.length === 0) return;
  chipContainer.innerHTML = docs.map(d => `
    <div class="file-chip">
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2" width="14" height="14"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
      ${d.filename} <span style="color:var(--text-muted);font-size:0.7rem">(${d.pages} pages, ${d.method})</span>
      ${d.ocrConfidence !== null ? `<span style="color:var(--amber);font-size:0.65rem;margin-left:2px">OCR ${d.ocrConfidence}%</span>` : ''}
    </div>
  `).join('');
}

function renderCriteria(criteria) {
  const typeIcon = { financial: '💰', technical: '⚙️', compliance: '📜' };
  const list = document.getElementById('criteria-list');
  const badges = document.getElementById('criteria-badges');
  const detailsCard = document.getElementById('extraction-details-card');
  const details = document.getElementById('extraction-details');

  const mandatory = criteria.filter(c => c.mandatory).length;
  const optional = criteria.filter(c => !c.mandatory).length;

  badges.innerHTML = `
    <span class="badge badge-mandatory">Mandatory: ${mandatory}</span>
    <span class="badge badge-optional">Optional: ${optional}</span>
  `;

  list.innerHTML = criteria.map((c, i) => `
    <div class="criteria-item fade-in" style="animation-delay:${0.05 + i * 0.04}s">
      <div class="criteria-num">${i + 1}</div>
      <div class="criteria-info">
        <div class="criteria-name">${c.name}</div>
        <div class="criteria-desc">${c.description}</div>
        <div class="criteria-meta">
          <span class="badge ${c.mandatory ? 'badge-mandatory' : 'badge-optional'}">${c.mandatory ? 'Mandatory' : 'Optional'}</span>
          <span class="badge badge-processing">${typeIcon[c.type] || '📌'} ${c.type ? c.type.charAt(0).toUpperCase() + c.type.slice(1) : 'General'}</span>
          ${c.threshold ? `<span class="badge" style="background:var(--bg-glass);border:1px solid var(--border);color:var(--text-secondary)">Threshold: ${c.threshold}</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');

  // Extraction details
  const financial = criteria.filter(c => c.type === 'financial').length;
  const technical = criteria.filter(c => c.type === 'technical').length;
  const compliance = criteria.filter(c => c.type === 'compliance').length;

  detailsCard.hidden = false;
  details.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
      <div style="padding:16px;background:var(--bg-glass);border-radius:var(--radius-sm)">
        <div class="stat-label">Extraction Method</div>
        <p style="font-size:0.85rem;margin-top:6px">Gemini 2.0 Flash — multi-pass LLM analysis with structured JSON output</p>
      </div>
      <div style="padding:16px;background:var(--bg-glass);border-radius:var(--radius-sm)">
        <div class="stat-label">Criteria Classification</div>
        <p style="font-size:0.85rem;margin-top:6px">Financial (${financial}) • Technical (${technical}) • Compliance (${compliance})</p>
      </div>
      <div style="padding:16px;background:var(--bg-glass);border-radius:var(--radius-sm)">
        <div class="stat-label">Total Criteria</div>
        <p style="font-size:0.85rem;margin-top:6px;color:var(--green)">${criteria.length} criteria extracted</p>
      </div>
    </div>`;
}
