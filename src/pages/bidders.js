import { api } from '../api.js';

/**
 * Bidder Submissions page — Real bidder document upload with per-bidder forms.
 */
export function renderBidders() {
  return `
  <div class="glass-card slide-up">
    <div class="card-header">
      <h2>📤 Add New Bidder</h2>
    </div>
    <div class="card-body">
      <div style="display:flex;gap:12px;align-items:flex-end;margin-bottom:16px;flex-wrap:wrap">
        <div style="flex:1;min-width:200px">
          <label style="display:block;font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px">Bidder / Company Name</label>
          <input type="text" id="bidder-name-input" placeholder="e.g. SecureVision Technologies Pvt. Ltd."
            style="width:100%;padding:10px 14px;background:var(--bg-glass);border:1px solid var(--border);border-radius:var(--radius-sm);color:var(--text-primary);font-family:var(--font);font-size:0.85rem;outline:none;transition:border-color 0.2s"
            onfocus="this.style.borderColor='var(--accent)'" onblur="this.style.borderColor='var(--border)'"
          >
        </div>
      </div>
      <div class="upload-zone" id="bidder-upload-zone">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        <p>Upload this bidder's submission documents — <strong style="color:var(--accent-light)">click or drag files</strong></p>
        <p class="upload-hint">All submission documents (PDF, DOCX, JPG, PNG). OCR will be applied automatically to scanned documents.</p>
      </div>
      <input type="file" id="bidder-file-input" multiple accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.tiff,.tif,.bmp,.webp,.txt" style="display:none">
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap" id="bidder-file-chips"></div>
      <div style="margin-top:16px;display:flex;gap:10px">
        <button class="btn btn-primary" id="btn-upload-bidder" disabled>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          Upload & Process Bidder
        </button>
      </div>
    </div>
  </div>

  <div style="margin-top:20px" id="bidder-list">
    <p style="padding:12px;color:var(--text-muted);font-size:0.85rem" id="bidder-list-empty">Loading bidders...</p>
  </div>`;
}

export async function initBidders(app) {
  const fileInput = document.getElementById('bidder-file-input');
  const uploadZone = document.getElementById('bidder-upload-zone');
  const chipContainer = document.getElementById('bidder-file-chips');
  const nameInput = document.getElementById('bidder-name-input');
  const btnUpload = document.getElementById('btn-upload-bidder');
  let selectedFiles = [];

  // Open file dialog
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
      selectedFiles = [...selectedFiles, ...Array.from(e.dataTransfer.files)];
      renderChips();
    }
  });

  fileInput.addEventListener('change', () => {
    selectedFiles = [...selectedFiles, ...Array.from(fileInput.files)];
    renderChips();
    fileInput.value = ''; // reset so same file can be re-selected
  });

  function renderChips() {
    chipContainer.innerHTML = selectedFiles.map((f, i) => `
      <div class="file-chip">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-light)" stroke-width="2" width="14" height="14"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
        ${f.name} <span style="color:var(--text-muted);font-size:0.7rem">(${(f.size/1024/1024).toFixed(1)} MB)</span>
        <span class="remove" data-idx="${i}">✕</span>
      </div>
    `).join('');
    btnUpload.disabled = selectedFiles.length === 0 || !nameInput.value.trim();

    chipContainer.querySelectorAll('.remove').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        selectedFiles.splice(+btn.dataset.idx, 1);
        renderChips();
      });
    });
  }

  nameInput.addEventListener('input', () => {
    btnUpload.disabled = selectedFiles.length === 0 || !nameInput.value.trim();
  });

  // Upload bidder
  btnUpload.addEventListener('click', async () => {
    const name = nameInput.value.trim();
    if (!name || selectedFiles.length === 0) return;

    const progress = await app.showProcessing(
      `Processing ${name}...`,
      `Parsing ${selectedFiles.length} document(s) — running OCR on scanned files`,
      2000
    );

    const res = await api.uploadBidder(selectedFiles, name);
    if (res.ok) {
      progress.done();
      const b = res.data.bidder;
      app.showToast(`${b.name} — ${b.documents.length} document(s) processed`, 'success');
      selectedFiles = [];
      nameInput.value = '';
      renderChips();
      await app.refreshState();
      renderBidderList();
    } else {
      progress.fail();
      app.showToast(`Upload failed: ${res.error}`, 'error');
    }
  });

  // Load existing bidders
  await app.refreshState();
  renderBidderList();
}

function renderBidderList() {
  const container = document.getElementById('bidder-list');
  const empty = document.getElementById('bidder-list-empty');
  const bidders = window.appState.bidders;

  if (bidders.length === 0) {
    container.innerHTML = `<p style="padding:12px;color:var(--text-muted);font-size:0.85rem">No bidders uploaded yet. Use the form above to add bidder submissions.</p>`;
    return;
  }

  container.innerHTML = bidders.map((b, idx) => {
    const ocrDocs = b.documents ? b.documents.filter(d => d.ocrNeeded) : [];
    const sn = b.shortName || b.name.split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();
    const statusClass = b.overallStatus === 'eligible' ? 'badge-eligible' : b.overallStatus === 'ineligible' ? 'badge-ineligible' : b.overallStatus === 'review' ? 'badge-review' : 'badge-processing';
    const statusLabel = b.overallStatus === 'eligible' ? '✓ Evaluated' : b.overallStatus === 'ineligible' ? '✗ Evaluated' : b.overallStatus === 'review' ? '⚠ Needs Review' : '◌ Awaiting Evaluation';

    return `
    <div class="glass-card slide-up" style="animation-delay:${0.05 + idx * 0.06}s;margin-bottom:16px">
      <div class="card-header">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="eval-avatar">${sn}</div>
          <div>
            <h2 style="font-size:0.95rem">${b.name}</h2>
            <span style="font-size:0.75rem;color:var(--text-muted)">${b.id} • ${b.documents ? b.documents.length : 0} documents</span>
          </div>
        </div>
        <span class="badge ${statusClass}">${statusLabel}</span>
      </div>
      <div class="card-body" style="padding:12px 22px">
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
          ${(b.documents || []).map(d => `
          <div class="file-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="${d.ocrNeeded ? 'var(--amber)' : 'var(--accent-light)'}" stroke-width="2" width="14" height="14"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
            ${d.filename} <span style="color:var(--text-muted);font-size:0.7rem">(${d.pages || '?'} pg, ${d.method})</span>
            ${d.ocrNeeded ? '<span style="color:var(--amber);font-size:0.65rem;margin-left:2px">OCR</span>' : ''}
            ${d.ocrConfidence !== null && d.ocrConfidence !== undefined ? `<span style="color:var(--text-muted);font-size:0.65rem">${d.ocrConfidence}%</span>` : ''}
          </div>`).join('')}
        </div>
        ${ocrDocs.length > 0 ? `
        <div style="padding:10px 14px;background:var(--amber-bg);border:1px solid rgba(245,158,11,0.15);border-radius:var(--radius-sm);font-size:0.8rem;color:var(--amber)">
          ⚠ ${ocrDocs.length} document(s) required OCR processing: ${ocrDocs.map(d => d.filename).join(', ')}
        </div>` : `
        <div style="padding:10px 14px;background:var(--green-bg);border:1px solid rgba(34,197,94,0.15);border-radius:var(--radius-sm);font-size:0.8rem;color:var(--green)">
          ✓ All documents are digital text — no OCR required
        </div>`}
      </div>
    </div>`;
  }).join('');
}
