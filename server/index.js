import express from 'express';
import cors from 'cors';
import multer from 'multer';
import pathLib from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { DocumentParser } from './services/documentParser.js';
import { AIEngine } from './services/aiEngine.js';
import { AuditLogger } from './services/auditLogger.js';

// Load .env from server directory (not project root)
const __dirname = pathLib.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: pathLib.join(__dirname, '.env') });

const app = express();

// --- 1. DIRECTORY SETUP ---
const UPLOAD_DIR = pathLib.join(__dirname, 'uploads', 'general');
const BIDDER_UPLOAD_DIR = pathLib.join(__dirname, 'uploads', 'bidders');
const DATA_DIR = pathLib.join(__dirname, 'data');

[UPLOAD_DIR, BIDDER_UPLOAD_DIR, DATA_DIR].forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

// --- 2. MULTER CONFIGURATION ---
const tenderStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}_${file.originalname}`);
  }
});
const tenderUpload = multer({ storage: tenderStorage });

const bidderStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Create per-bidder subdirectory based on timestamp (actual name set later)
    const dir = pathLib.join(BIDDER_UPLOAD_DIR, req._bidderDir || 'unknown');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}_${file.originalname}`);
  }
});
const bidderUpload = multer({ storage: bidderStorage });

// --- 3. MIDDLEWARE ---
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Assign a bidder directory ID before multer processes files
app.use('/api/bidder/upload', (req, res, next) => {
  req._bidderDir = `bidder_${Date.now()}`;
  next();
});

const PORT = process.env.PORT || 3001;

// --- 4. STATE MANAGEMENT ---
const STATE_FILE = pathLib.join(DATA_DIR, 'state.json');
let state = { tender: null, criteria: [], bidders: [], evaluationRun: false };

if (fs.existsSync(STATE_FILE)) {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    if (raw.trim()) {
      state = JSON.parse(raw);
    }
  } catch (e) { console.error("State load error:", e); }
}

const saveState = () => fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

// --- 5. ROUTES ---

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, status: 'online', ai: { ok: !!process.env.OPENROUTER_API_KEY } });
});

// Get full state
app.get('/api/state', (req, res) => {
  res.json({ ...state });
});

// Upload tender document(s)
app.post('/api/tender/upload', tenderUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file received." });

    const parsedData = await DocumentParser.parse(req.file.path, req.file.originalname);

    // Build the document entry
    const docEntry = {
      filename: req.file.originalname,
      path: req.file.path,
      size: req.file.size,
      pages: parsedData.pages,
      method: parsedData.method,
      ocrConfidence: parsedData.ocrConfidence
    };

    // If tender already exists, append document; otherwise create new tender
    if (!state.tender) {
      state.tender = {
        id: `TENDER-${Date.now()}`,
        name: req.file.originalname,
        documents: [docEntry],
        text: parsedData.text,
        timestamp: new Date()
      };
    } else {
      state.tender.documents.push(docEntry);
      state.tender.text += '\n\n' + parsedData.text;
    }

    AuditLogger.log('Tender Upload', { filename: req.file.originalname, method: parsedData.method });
    saveState();
    res.json({ message: 'Upload and parsing successful', tender: state.tender });
  } catch (error) {
    console.error("Upload Route Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// AI extraction of criteria from tender text
app.post('/api/tender/extract-criteria', async (req, res) => {
  try {
    if (!state.tender || !state.tender.text) {
      return res.status(400).json({ error: "Please upload a document first." });
    }

    const criteria = await AIEngine.extractCriteria(state.tender.text);
    state.criteria = criteria;
    AuditLogger.log('Criteria Extracted', { count: criteria.length });
    saveState();
    res.json({ message: "Extraction successful", criteria });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ error: `AI failed to process request: ${error.message}` });
  }
});

// Get current criteria
app.get('/api/tender/criteria', (req, res) => {
  res.json({ criteria: state.criteria });
});

// Upload bidder submission documents
app.post('/api/bidder/upload', bidderUpload.array('files', 20), async (req, res) => {
  try {
    const bidderName = req.body.bidderName;
    if (!bidderName) {
      return res.status(400).json({ error: "Bidder name is required." });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files received." });
    }

    // Parse all uploaded documents
    const documents = await DocumentParser.parseMultiple(req.files);

    // Build bidder object
    const bidder = {
      id: `BID-${Date.now()}`,
      name: bidderName,
      shortName: bidderName.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase(),
      documents: documents.map(d => ({
        filename: d.filename,
        size: d.size,
        pages: d.pages,
        method: d.method,
        ocrConfidence: d.ocrConfidence,
        ocrNeeded: d.method === 'tesseract-ocr',
        text: d.text
      })),
      overallStatus: 'pending',
      evaluations: {}
    };

    state.bidders.push(bidder);
    AuditLogger.log('Bidder Uploaded', { name: bidderName, documents: documents.length });
    saveState();
    res.json({ message: `Bidder "${bidderName}" uploaded`, bidder });
  } catch (error) {
    console.error("Bidder Upload Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get all bidders
app.get('/api/bidders', (req, res) => {
  res.json({ bidders: state.bidders });
});

// Run AI evaluation
app.post('/api/evaluate', async (req, res) => {
  try {
    if (!state.tender) {
      return res.status(400).json({ error: "No tender uploaded." });
    }
    if (state.criteria.length === 0) {
      return res.status(400).json({ error: "No criteria extracted." });
    }
    if (state.bidders.length === 0) {
      return res.status(400).json({ error: "No bidders uploaded." });
    }

    // Evaluate each bidder against each criterion
    for (const bidder of state.bidders) {
      const bidderText = (bidder.documents || []).map(d => d.text || '').join('\n\n');

      try {
        const evaluation = await AIEngine.evaluateBidder(bidderText, state.criteria, bidder.name);
        bidder.evaluations = evaluation.evaluations || {};
        bidder.overallStatus = evaluation.overallStatus || 'review';
        bidder.overallReason = evaluation.overallReason || '';
      } catch (err) {
        console.error(`Evaluation error for ${bidder.name}:`, err);
        bidder.overallStatus = 'review';
        bidder.overallReason = `AI evaluation failed: ${err.message}`;
      }
    }

    state.evaluationRun = true;

    const summary = {
      eligible: state.bidders.filter(b => b.overallStatus === 'eligible').length,
      ineligible: state.bidders.filter(b => b.overallStatus === 'ineligible').length,
      review: state.bidders.filter(b => b.overallStatus === 'review').length
    };

    AuditLogger.log('Evaluation Complete', summary);
    saveState();
    res.json({ message: 'Evaluation complete', summary, bidders: state.bidders });
  } catch (error) {
    console.error("Evaluation Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get audit log
app.get('/api/audit', (req, res) => {
  const log = AuditLogger.getAll();
  res.json({ log });
});

// Clear audit log
app.delete('/api/audit', (req, res) => {
  AuditLogger.clear();
  res.json({ message: 'Audit trail cleared successfully' });
});

// Reset system state
app.post('/api/reset', (req, res) => {
  state = { tender: null, criteria: [], bidders: [], evaluationRun: false };
  AuditLogger.log('System Reset', { by: 'user' });
  saveState();

  // Clean up uploaded files
  try {
    if (fs.existsSync(UPLOAD_DIR)) {
      fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    if (fs.existsSync(BIDDER_UPLOAD_DIR)) {
      fs.rmSync(BIDDER_UPLOAD_DIR, { recursive: true, force: true });
      fs.mkdirSync(BIDDER_UPLOAD_DIR, { recursive: true });
    }
  } catch (e) {
    console.error("Cleanup error:", e);
  }

  res.json({ message: 'System reset successfully' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Backend running on http://localhost:${PORT}`);
  console.log(`🔑 API Key: ${process.env.OPENROUTER_API_KEY ? 'Configured ✓' : 'MISSING ✗'}\n`);
});