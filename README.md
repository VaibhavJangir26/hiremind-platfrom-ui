# Bluewave Technologies — HireMind Platform UI

Official frontend for **Bluewave Technologies** and the **HireMind** AI-powered recruitment platform, built with **pure HTML5, CSS3, and Vanilla ES6+ JavaScript** (zero frameworks, zero build step).

---

## Features

### Company & Public Website
- **Centered Floating Navigation:** Responsive floating pill navbar on desktop and slide-over mobile drawer.
- **Dedicated Pages:**
  - `#landing` — Overview, core engineering stack (Java, Flutter, AI Agents), selected builds, and live openings.
  - `#services` — Java & Spring Boot, Flutter Cross-Platform, Java + Flutter Product Pods, and Custom RAG & AI Co-Pilots.
  - `#work` — Flagship case studies (**ApexBank**, **BookForge**, **NutriVision-AI**, **Bluewave Enterprise RAG**).
  - `#about` — Engineering principles and studio capabilities.
  - `#contact` — Structured project inquiry builder with one-click email and clipboard copy.
  - `#job/<jobId>` — Dedicated role specification page that parses structured JSON or plain-text job descriptions into clean sections.

### Candidate Portal (`#candidate`)
- **Authentication & OTP Verification:** Email/username availability check, 6-digit OTP verification, login, token refresh, and password recovery.
- **Open Roles & 1-Step PDF Apply:** Browse active openings and submit applications with `multipart/form-data` PDF resume upload and optional cover letter.
- **Application Tracking & Withdrawal:** Filter applications by status (`APPLIED`, `IN_REVIEW`, `SHORTLISTED`, `REJECTED`, `WITHDRAWN`) or date, view uploaded PDFs, and withdraw active applications.
- **Profile Management:** Update personal details, address, avatar image, and password.

### Recruiter Hub (`#recruiter`)
- **Job Management:** Publish new roles, edit existing postings, and filter by status (`ACTIVE`, `DRAFT`, `CLOSED`).
- **Dedicated Applicants Pipeline (`#recruiter/job/<jobId>/applicants`):** Full-screen candidate review table with stage filtering, `aiFitScore` sorting, status transition guardrails, and resume PDF links.
- **AI ATS Screening & Persisted History (`#recruiter/job/<jobId>/screening-history`):** Run Hybrid RRF + Gemini ATS evaluations (`POST /api/v1/screening`) with incremental or `rescreenAll` modes, and inspect saved leaderboards (`GET /api/v1/screening/job/{jobId}`) with inline status updates.
- **Scoped AI Co-Pilot:** Conversational RAG assistant (`POST /api/v1/assistant/chat`) scoped strictly to a selected **Job** or **Single Candidate**, with per-user session history and thinking indicators.

---

## Project Structure

```text
hiremind-ui/
├── index.html
├── assets/
│   └── logo.png
└── src/
    ├── css/
    │   ├── variables.css
    │   ├── base.css
    │   ├── layout.css
    │   └── components.css
    └── js/
        ├── main.js
        ├── api.js
        ├── data/companyData.js
        ├── utils/
        │   ├── auth.js
        │   ├── dom.js
        │   ├── jobDescription.js
        │   └── storage.js
        ├── components/
        │   ├── ApplyModal.js
        │   ├── AuthModal.js
        │   ├── Icons.js
        │   ├── JobCard.js
        │   ├── LegalModal.js
        │   ├── Loader.js
        │   ├── Modal.js
        │   ├── Navbar.js
        │   └── Toast.js
        └── pages/
            ├── LandingPage.js
            ├── ServicesPage.js
            ├── WorkPage.js
            ├── AboutPage.js
            ├── ContactPage.js
            ├── CandidateView.js
            ├── JobDetailPage.js
            ├── RecruiterView.js
            ├── JobApplicantsPage.js
            └── ScreeningHistoryPage.js
```

---

## Getting Started

1. **Start the HireMind Spring Boot backend** (default expected API base: `http://localhost:8100/api/v1`).
   - To point to a different backend URL, set `localStorage.setItem('hiremind_api_base', 'http://localhost:<PORT>/api/v1')` in your browser DevTools console.
2. **Serve `hiremind-ui` over HTTP** (required for ES modules):
   ```bash
   python3 -m http.server 5500
   ```
   Or use VS Code **Live Server** on port `5500`.
3. Open `http://localhost:5500` in your browser.
