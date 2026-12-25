# 🧠 Cognitic Tender IQ

**AI-Powered Tender Evaluation & Eligibility Analysis Platform for CRPF Government Procurement**

Cognitic Tender IQ automates the evaluation of complex government tender submissions. It parses heterogeneous documents (PDF, DOCX, scanned images via OCR), extracts eligibility criteria using AI, performs automated compliance checks on bidder submissions, and generates auditable reports.

#this is for anyone trying to access this project, this is made opensource for you to see and check the application on your own accord and feel free to report any issue with it, we have given step by step process to run this on your machine from here .

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Getting Started](#-getting-started)
- [Project Structure](#-project-structure)
- [API Endpoints](#-api-endpoints)
- [Usage Guide](#-usage-guide)
- [Troubleshooting](#-troubleshooting)

---

## ✨ Features

| Feature | Description |
|---|---|
| **Document Parsing** | Supports PDF, DOCX, TXT, and image files (JPG, PNG, TIFF, etc.) |
| **OCR Support** | Scanned/image-based documents are processed via Tesseract.js |
| **AI Criteria Extraction** | Automatically extracts eligibility criteria from tender documents using Google Gemini AI |
| **Bidder Evaluation** | Evaluates each bidder's submission against all extracted criteria |
| **Audit Trail** | Every action is logged for transparency and compliance |
| **Dark Mode UI** | Premium dark-themed interface with glassmorphism design |

---

## 🛠 Tech Stack

**Frontend:**
- HTML5, CSS3, Vanilla JavaScript
- Vite (dev server + build tool)
- Google Fonts (Inter, JetBrains Mono)

**Backend:**
- Node.js + Express.js
- Multer (file uploads)
- pdfjs-dist (PDF parsing)
- Mammoth (DOCX parsing)
- Tesseract.js (OCR for scanned images)
- OpenAI SDK → routed through [OpenRouter](https://openrouter.ai) to Google Gemini 2.0 Flash

---

## 📦 Prerequisites

Before running this project, ensure you have the following installed:

| Tool | Minimum Version | Download |
|---|---|---|
| **Node.js** | v18 or higher | [https://nodejs.org](https://nodejs.org) |
| **npm** | v9 or higher | Comes with Node.js |
| **Git** | Any recent version | [https://git-scm.com](https://git-scm.com) |

You also need a **free API key** from one of these:
- **OpenRouter** (recommended): [https://openrouter.ai/keys](https://openrouter.ai/keys)
- **Google AI Studio** (Gemini): [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)

---

## 🚀 Getting Started

### Step 1: Clone the Repository

```bash
git clone https://github.com/appajicse2004-gif/cognitic-tender-iq
cd cognitic-tender-iq
```

### Step 2: Install Dependencies

Install all frontend and backend dependencies in one go (they share the same `package.json`):

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the `server/` folder:

```bash
# On Windows (Command Prompt)
copy server\.env.example server\.env

# On Windows (PowerShell)
Copy-Item server\.env.example server\.env

# On macOS / Linux
cp server/.env.example server/.env
```

Now open `server/.env` in any text editor and add your API key:

```env
# ===== TenderAI Environment Configuration =====
# Get your free API key from: https://openrouter.ai/keys
OPENROUTER_API_KEY=sk-or-v1-your-actual-api-key-here
PORT=3001
```



### Step 4: Start the Backend Server

Open a terminal and run:

```bash
node server/index.js
```

You should see:

```
🚀 Backend running on http://localhost:3001
🔑 API Key: Configured ✓
```

### Step 5: Start the Frontend Dev Server

Open a **second terminal** and run:

```bash
npm run dev
```

You should see:

```
  VITE v8.x.x  ready in XXXms

  ➜  Local:   http://localhost:5173/
```

### Step 6: Open the App

Open your browser and navigate to:

```
http://localhost:5173
```

**You're all set!** The platform is now running locally.

---

## 📁 Project Structure

```
cognitic-tender-iq/
├── index.html                  # Main HTML entry point
├── main.js                     # Frontend app bootstrap & routing
├── style.css                   # Global styles (dark theme, animations)
├── vite.config.js              # Vite config (proxy to backend on :3001)
├── package.json                # Dependencies & scripts
│
├── src/
│   ├── api.js                  # Frontend API helper functions
│   ├── main.ts                 # App initialization
│   ├── mockData.js             # Sample/mock data
│   ├── style.css                # Component-level styles
│   └── pages/
│       ├── dashboard.js        # Dashboard page
│       ├── tender.js           # Tender upload & analysis page
│       ├── bidders.js          # Bidder submissions page
│       ├── evaluation.js       # AI evaluation page
│       └── report.js           # Audit report page
│
├── server/
│   ├── index.js                # Express server entry point
│   ├── .env.example            # Environment variable template
│   ├── .env                    # Your actual API key (git-ignored)
│   └── services/
│       ├── aiEngine.js         # AI integration (OpenRouter → Gemini)
│       ├── documentParser.js   # PDF, DOCX, image, TXT parsing
│       └── auditLogger.js      # Audit trail logging
│
└── public/                     # Static assets
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check & API key status |
| `GET` | `/api/state` | Get full application state |
| `POST` | `/api/tender/upload` | Upload tender document (multipart form) |
| `POST` | `/api/tender/extract-criteria` | AI-extract eligibility criteria |
| `GET` | `/api/tender/criteria` | Get extracted criteria |
| `POST` | `/api/bidder/upload` | Upload bidder documents (multipart form) |
| `GET` | `/api/bidders` | Get all bidders |
| `POST` | `/api/evaluate` | Run AI evaluation on all bidders |
| `GET` | `/api/audit` | Get audit trail log |
| `DELETE` | `/api/audit` | Clear audit trail |
| `POST` | `/api/reset` | Reset entire system state |

---

## 📖 Usage Guide

### 1. Upload a Tender Document
- Navigate to **Tender Analysis** in the sidebar
- Upload a PDF, DOCX, or image of the tender notice
- The system parses the document and extracts text

### 2. Extract Eligibility Criteria
- Click **"Extract Criteria"** button on the Tender Analysis page
- AI analyzes the tender text and identifies all eligibility criteria
- Each criterion is classified as financial, technical, or compliance

### 3. Upload Bidder Submissions
- Navigate to **Bidder Submissions**
- Enter the bidder's company name
- Upload one or more documents (PDF, DOCX, images)
- Repeat for each bidder

### 4. Run AI Evaluation
- Navigate to **Evaluation**
- Click **"Run Evaluation"**
- AI evaluates each bidder against every criterion
- Results show eligible ✅, ineligible ❌, or needs review ⚠️

### 5. View Audit Report
- Navigate to **Audit Report** for a complete trail of all actions

---

## 🔧 Troubleshooting

### "API Key: MISSING ✗" when starting the server
- Make sure `server/.env` exists (not just `server/.env.example`)
- Ensure `OPENROUTER_API_KEY` is set with a valid key
- No spaces or quotes around the key value

### Port 3001 is already in use
Change the port in `server/.env`:
```env
PORT=3002
```

### Frontend can't connect to backend
- Make sure the backend is running **before** starting the frontend
- The Vite proxy in `vite.config.js` forwards `/api` requests to `http://127.0.0.1:3001`
- If you changed the backend port, update `vite.config.js` to match

### PDF parsing fails
- Ensure the PDF contains extractable text (not just scanned images)
- For scanned PDFs, the system falls back to OCR but results may vary

### npm install fails
- Delete `node_modules` and `package-lock.json`, then re-run:
  ```bash
  rm -rf node_modules package-lock.json   # macOS/Linux
  rmdir /s /q node_modules & del package-lock.json   # Windows CMD
  npm install
  ```

---

## 📜 Available npm Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite frontend dev server (port 5173) |
| `npm run server` | Start Express backend server (port 3001) |
| `npm run build` | Build production frontend bundle |
| `npm run preview` | Preview production build locally |

---

## 📄 License

This project is developed for **CRPF (Central Reserve Police Force)** government procurement evaluation purposes.

---

<p align="center">
  Built with ❤️ using Node.js, and in collaboration with team cognitic
</p>
