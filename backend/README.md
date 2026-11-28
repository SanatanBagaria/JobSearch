# SYS-86 // JOB-RADAR.IN - PYTHON FLASK REST API

Production-grade Python Flask backend for the Indian Tech Job Targeter & Multi-Resume Workstation.

## Architecture

- **Framework**: Flask with Blueprints (`/api/auth`, `/api/resumes`, `/api/preferences`, `/api/jobs`, `/api/applications`, `/api/tailor`)
- **Database**: MongoDB with PyMongo (automatic fallback to in-memory store if local MongoDB is offline)
- **AI Engine**: Google Gemini 2.5 Flash / 2.0 Flash (`google-genai` / `google-generativeai`)
- **Authentication**: JWT Bearer tokens (HS256) + bcrypt password hashing + Google/GitHub OAuth2 handshake

## Local Setup

```bash
# 1. Create and activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp ../.env.example .env

# 4. Run Flask Server
python app.py
```

The API will be available at: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`
