# SYS-86 // JOB-RADAR.IN

> **Next-Generation Indian Tech Job Targeter & Multi-Resume AI Workstation**  
> Powered by React 19, Tailwind CSS, Python Flask, PyMongo (MongoDB Atlas / Local), and Google Gemini 2.5 Flash.

---

## 🏛️ System Architecture & Directory Layout

This project has been modularized and restructured from a monolithic prototype into a clean, industry-standard full-stack repository:

```
Automatic_Job_2/
├── README.md                          # Comprehensive documentation & system specifications
├── docker-compose.yml                 # Docker multi-service orchestration (React + Flask + MongoDB)
├── .gitignore                         # Standard ignores for Python, Node, environment files
├── .env.example                       # Root environment variables configuration template
│
├── frontend/                          # Modular React 19 / Vite Application
│   ├── package.json                   # Dependencies & scripts
│   ├── vite.config.js                 # Proxy config to Flask backend (/api -> :5000) & path aliases
│   ├── index.html                     # Semantic HTML5, retro monospace typography, SEO tags
│   ├── tailwind.config.js             # Retro-hardware brutalist theme tokens
│   ├── postcss.config.js
│   ├── src/
│   │   ├── main.jsx                   # React root with AuthProvider & JobProvider
│   │   ├── App.jsx                    # View orchestration & layout chassis
│   │   ├── index.css                  # Brutalist scanline styling & range slider tokens
│   │   │
│   │   ├── constants/                 # Core seeds & configuration constants
│   │   │   ├── initialResumes.js      # Vault profiles (Backend SDE, AI/ML, FullStack)
│   │   │   ├── initialJobs.js         # Top Indian tech roles (Razorpay, Sarvam AI, Zerodha, etc.)
│   │   │   └── navigation.js          # F1-F6 keys, tabs, kanban stages, tech hubs
│   │   │
│   │   ├── services/                  # Business logic & network layers
│   │   │   ├── api.js                 # Unified Fetch/Axios API client with JWT headers
│   │   │   └── scoringEngine.js       # Client multi-factor composite scoring engine (0-99%)
│   │   │
│   │   ├── context/                   # React Context state stores
│   │   │   ├── AuthContext.jsx        # JWT + OAuth2 user session state & token management
│   │   │   └── JobContext.jsx         # Resumes, jobs, preferences, kanban items, filters state
│   │   │
│   │   ├── components/
│   │   │   ├── layout/                # Header, Footer, TelemetryStrip, Toast
│   │   │   ├── vault/                 # ResumeVault, ResumeCard, ResumeUploader
│   │   │   ├── params/                # ParamsControl, RoleYoeSection, PackageLocationSection, FocusSkillsSection
│   │   │   ├── radar/                 # JobRadar, RadarFilterBar, JobCard
│   │   │   ├── kanban/                # KanbanPipeline, KanbanColumn, KanbanCard
│   │   │   ├── tailor/                # TailorStudio, TailorJobSelector, TailoredBullets, ColdDmCard
│   │   │   ├── backend-inspector/     # BackendInspector, MongoViewer, ApiRoutesGuide
│   │   │   ├── modals/                # AuthModal (JWT & OAuth), AddJobModal (Paste JD)
│   │   │   └── common/                # RetroScoreBar, SkillChip
│   │   │
│   │   └── utils/                     # Clipboard helper & text formatters
│   └── Dockerfile
│
└── backend/                           # Python Flask + PyMongo + Gemini REST API
    ├── requirements.txt               # Flask, PyMongo, PyJWT, bcrypt, pypdf, python-docx, google-genai
    ├── app.py                         # Flask application factory, CORS & health check
    ├── config.py                      # Environment configuration
    ├── database.py                    # PyMongo singleton with automatic in-memory mock fallback
    ├── models/                        # Dataclasses & initial seed data
    ├── routes/                        # Blueprint routers (/api/auth, /api/resumes, /api/preferences, etc.)
    ├── services/                      # Gemini 2.5 Flash parsing & Python scoring engine
    └── Dockerfile
```

---

## 🧮 Multi-Factor AI Scoring Algorithm

The matching engine computes a composite score (0-99%) evaluated against either your **Single Primary Resume** or **Auto-Best Resume** across all profiles in your vault:

1. **Base Resume Skill Overlap (35 Points Max)**:  
   $$\text{Score} = \text{round}\left(\frac{\text{Matched Skills}}{\text{Total Job Skills}} \times 35\right)$$
2. **Priority Focus Skills Boost (25 Points Max)**:  
   1.5x weight multiplier for skills you're prioritizing (even if not yet on all resumes).
3. **Years of Experience (YoE) Fit (15 Points Max)**:  
   Supports instantaneous dashboard override without altering resume documents.
4. **Package Hint (₹ LPA) Alignment (15 Points Max)**:  
   Matches against candidate's acceptable CTC floor and target upper bound.
5. **Location, Work Mode & Notice Period Fit (10 Points Max)**:  
   Evaluates Indian tech hub availability (Bengaluru, Hyderabad, Pune, Gurugram, Mumbai, Chennai, Remote), hybrid/remote preferences, and join turnaround (≤30d, immediate).
6. **Track Bonus (+3 Points)**:  
   Matches target engineering track (Backend, AI/ML, Full Stack).

---

## 🚀 Quickstart Guide

### Option 1: Docker Compose (All-in-One)

```bash
# Clone and start full stack (MongoDB + Flask + React)
docker-compose up --build
```
- Frontend UI: `http://localhost:3000`
- Backend API: `http://localhost:5000/api/health`

---

### Option 2: Running Locally

#### 1. Backend (Python Flask + PyMongo)
```bash
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\activate   # Windows (or: source venv/bin/activate on Unix)

# Install dependencies
pip install -r requirements.txt

# Run Flask backend (starts on http://localhost:5000)
python app.py
```

> **Note**: If a local MongoDB instance is not active, `database.py` seamlessly falls back to a built-in in-memory document store so you can develop and test immediately without configuring a database server!

#### 2. Frontend (React 19 + Vite)
```bash
cd frontend

# Install npm dependencies
npm install

# Start Vite dev server (starts on http://localhost:3000)
npm run dev
```

---

## 🔑 Environment Configuration

Create a `.env` file based on `.env.example`:

```ini
FLASK_PORT=5000
MONGO_URI=mongodb://localhost:27017/job_radar_india
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-2.5-flash
JWT_SECRET_KEY=sys86_super_secure_jwt_secret_key_india_tech_2026_x99
```

---

## 🛡️ Key Features

- **Multi-Resume Vault (F1)**: Ingest, manage, and inspect multiple tailored resumes (PDF/DOCX/Text) with Gemini 2.5 Flash structured parsing.
- **Off-Resume Parameters (F2)**: Real-time steering of matching weights (YoE override, focus boosts, package ranges, notice period).
- **Job Radar & Match Engine (F3)**: High-precision filtering, composite scoring, and real-time feed synchronization.
- **Application Kanban Pipeline (F4)**: Stage tracking from Saved to Offer with interview notes.
- **Gemini Tailoring Studio (F5)**: ATS-optimized bullet rewrites, high-signal recruiter cold DMs, and company interview prep.
- **Backend Inspector (F6)**: Live BSON/JSON collection inspector and API endpoint reference.
