# Job Targeter — Collaboration Roadmap & To-Do List

This document tracks our step-by-step roadmap to build a smooth, intuitive, and focused product.

---

## 🎯 Core Philosophy
Keep it simple, focused, and seamless:
1. **User Account**: Clean sign-in & sign-up (Email/Password via MongoDB + Google & GitHub OAuth).
2. **Resume Parsing**: Extract only what matters from the candidate's resume accurately.
3. **Preferences & Filters**: Ask the user for essential details in one unified, natural place.
4. **Matching Engine**: Compare candidate profile to job requirements reliably and rank them clearly.
5. **Unified Frontend Experience**: Put related things together so the user doesn't have to jump across disconnected screens.

---

## 📋 Step-by-Step Execution Plan

### Phase 1: Authentication & Accounts (Current Priority)
- [ ] **1.1 Email/Password Authentication (MongoDB)**
  - Verify registration and login against live MongoDB.
  - Test session persistence so user stays logged in across page reloads.
- [ ] **1.2 Social Authentication (Google & GitHub OAuth)**
  - Plan and set up OAuth credentials/flow for Google Sign-In.
  - Plan and set up OAuth credentials/flow for GitHub Sign-In.
  - Verify that user profiles created via OAuth link cleanly with MongoDB.

---

### Phase 2: Resume Parsing
- [ ] **2.1 Define Key Fields to Extract**
  - Discuss and finalize what data points we actually need (e.g., Name, Primary Role, Technical Skills, Years of Experience, Education).
- [ ] **2.2 Parser Implementation**
  - Build a clean extraction pipeline (PDF/DOCX to structured data).
  - Test with diverse real-world technical resumes.
- [ ] **2.3 User Review & Editing**
  - Allow the user to see, verify, and quickly tweak extracted details.

---

### Phase 3: Filters & Preferences
- [ ] **3.1 Identify Essential vs Unnecessary Filters**
  - Filter out clutter and keep only practical criteria (e.g., Target Roles, Experience bracket, Locations/Remote preference, Expected Salary).
- [ ] **3.2 Unified Placement**
  - Consolidate preference inputs so they sit right next to the resume profile or search flow rather than scattered across multiple modals.

---

### Phase 4: Job Matching Engine
- [ ] **4.1 Baseline Matching Logic**
  - Skill overlap calculation (Direct skill match vs related skills).
  - Experience qualification check (Candidate YoE vs Job YoE requirements).
  - Location/Work mode compatibility check.
- [ ] **4.2 Transparent Scoring**
  - Clear explanation of why a job matched and what skills are missing.
- [ ] **4.3 Testing & Iterative Calibration**
  - Test against authentic job postings to verify rankings make sense.

---

### Phase 5: Streamlined Frontend UX
- [ ] **5.1 Single-Flow Interface Design**
  - Design a natural journey: Sign in -> Upload Resume -> Quick confirmation of profile & preferences -> Instant matched jobs feed.
- [ ] **5.2 Component Reorganization**
  - Group similar actions together to eliminate clutter.
