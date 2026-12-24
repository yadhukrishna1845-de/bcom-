# B.Com Career & Practice Labs Portal

> An interactive learning and career development platform for Indian B.Com undergraduate students.

**B.Com Career & Practice Labs Portal** connects commerce theory with practical simulations across accounting, banking, corporate operations, government competitive exams, fintech, and financial statement analysis — paired with **SANTA AI**, an academic hint-first tutor powered by an isolated Express + Google Gemini backend.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features by Phase](#features-by-phase)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Local Development Commands](#local-development-commands)
- [Testing Commands](#testing-commands)
- [Financial Formula Notes](#financial-formula-notes)
- [Company Library Data Information](#company-library-data-information)
- [SANTA AI Configuration](#santa-ai-configuration)
- [Student Dashboard Storage](#student-dashboard-storage)
- [Deployment Instructions (Render)](#deployment-instructions-render)
- [Troubleshooting](#troubleshooting)
- [Project Limitations](#project-limitations)
- [Future Improvements](#future-improvements)
- [Contributing & License](#contributing--license)

---

## Project Overview

B.Com undergraduates often study accounting standards, taxation slabs, banking credit appraisal, and corporate ratios in isolation from real workflows. This portal lets students:

- **Explore career options** across 11 commerce departments and 31 structured role profiles using a deterministic **15-question Career Finder** (`/career-finder`).
- **Practise 19 interactive laboratories** (`/labs/:labId`) inside a shared `LabShell` with Easy/Medium/Hard difficulty levels, hint penalties, and validated formula engines.
- **Analyse 26 Indian companies** (`/companies`, `/companies/:id`, `/companies/compare`) with separate Banking vs. Corporate Ind AS financial statement layouts, three-year trend charts, computed ratios, and 130 practice case questions.
- **Learn interactively with SANTA AI** (Smart Academic Navigator & Teaching Assistant) via a floating widget that reads safe route/lab context and guides students with hints before full answers.
- **Track progress on the Student Dashboard** (`/dashboard`) with Recharts score trends, department strength classification, weak-topic alerts, 19 achievement badges, and LocalStorage persistence.

---

## Features by Phase

- **Phase 1 — Core Portal:** Responsive Home landing page (`/`), persistent Navbar with global search across departments/roles/labs/companies, Light/Dark theme switcher, Breadcrumbs, and Footer.
- **Phase 2 — Departments, Roles & Career Finder:**
  - `/departments` and `/departments/:id` with 9 structured sections (overview, day in the life, duties, technical/soft skill paths, searchable certifications, indicative salary bands in INR, 4-stage roadmap, 10 interview Q&As, career actions).
  - `/roles/:id` covering 31 role profiles with saving/bookmarking and roadmap PDF export.
  - `/career-finder`: 15-question weighted assessment matching departments and roles (`0–100%`), plus multi-criteria filters.
- **Phase 3 — Accounting, Finance, Banking & Insurance Labs (9 Labs):**
  - **Accounting & Finance:** Journal & T-Ledger / Trial Balance Simulator (`accounting-journal-ledger`), GST & Old-vs-New Income Tax Workbench (`accounting-tax-workbench`), Financial Statement Ratio Analyzer (`accounting-ratio-analyzer`), Audit Error-Spotting Challenge (`accounting-audit-challenge`).
  - **Banking & Insurance:** Loan & Credit Risk Simulator (`banking-loan-credit-risk`), CAMEL & Bank Comparison (`banking-camel-analyzer`), Branch Operations Branching Scenarios (`banking-branch-ops`), Educational Underwriting Calculator (`banking-underwriting`), Wealth Portfolio Builder (`banking-wealth-portfolio`).
- **Phase 4 — Corporate, Government & Technology Labs (10 Labs):**
  - **Corporate & Management:** Bias-Flagging Resume Screening & Statutory Payroll Payslip Engine (`corporate-resume-payroll`), Objection-Handling Sales Pitch & 7-Stage CRM Kanban (`corporate-sales-crm`), Multi-Month EOQ, Reorder Point & Cash Conversion Cycle (`corporate-inventory-ccc`).
  - **Government Sector:** Reload-Safe Timed Mock Exam Room for SSC CGL, RRB NTPC, RBI, & State PSC (`/labs/mock-exam` / `government-mock-exam`), CAG Audit + PSU Finance + Commercial Tax Cases (`government-audit-psu`).
  - **Technology & Modern Roles:** CSV / Sample KPI Dashboard Builder (`tech-kpi-dashboard`), SAP FICO P2P Training (`tech-sap-fico-p2p`), Campaign & ROI Planner (`tech-campaign-roi`), E-Commerce Operations Queue (`tech-ecommerce-ops`), Integrated 3-Statement Financial Modeling Sandbox (`tech-financial-model`).
- **Phase 5 — 26-Company Financial Library:** 6 sectors (Banking, IT & Technology, FMCG, Automobile & Manufacturing, Pharmaceuticals, Conglomerate/Energy/Telecom), dedicated Banking vs Corporate layouts, Recharts 3-year trend visualisations, company comparison workspace (`/companies/compare`), case study quizzes, and sanitized CSV exports.
- **Phase 6 — SANTA AI & Express Server:** Isolated Express backend (`server/`) wrapping Google `@google/genai`, Helmet headers, strict CORS allowlisting, Zod validation, IP rate limiting, page-aware frontend context collector, floating desktop panel / mobile full-screen dialog (`ChatWidget.jsx`).
- **Phase 7 — Personalised Student Dashboard:** KPI cards, Score Trend line chart, Department Strength Bar/Radar chart, weighted Career Recommendations, Next Recommended Lab, Saved Roles, Weak Topics (with direct `Ask SANTA AI` launch), Recent Activity log, 19 Achievement Badges, editable local student name, and scoped Reset dialogs.
- **Phase 8 — End-to-End Testing, Responsive Audit & Documentation:** Hand-checked formula verification, CSV formula-injection neutralization, route-level React lazy code-splitting, 6-configuration `(360px, 768px, 1280px) × (Light, Dark)` verification across 13 routes, and full test reporting ([PHASE_8_TEST_REPORT.md](docs/PHASE_8_TEST_REPORT.md)).

---

## Technology Stack

### Frontend
- **React 18** (`react`, `react-dom`) with **React Router v6** (`react-router-dom`) and `React.lazy` route code-splitting
- **Vite 7** (`vite`, `@vitejs/plugin-react`)
- **Tailwind CSS 3** (`tailwindcss`, `postcss`, `autoprefixer`) with class-based Light/Dark mode
- **Recharts 2** (`recharts`) for responsive Line, Bar, Area, Pie, and Radar visualisations
- **Lucide React** (`lucide-react`) icons
- **Browser LocalStorage / SessionStorage** + local **JSON datasets** (`src/data/`)

### Backend (`server/`)
- **Node.js** (ES modules) + **Express 4** (`express`)
- **Google GenAI SDK** (`@google/genai`)
- **Security & Reliability:** `helmet`, `cors`, `express-rate-limit`, `zod`, `compression`, `dotenv`

### Testing
- **Node.js Built-in Test Runner** (`node --test`) for unit, formula, security, data-integrity, and mocked HTTP integration tests
- **Google Chrome DevTools Protocol (CDP)** automated headless Chromium checks across `360px`, `768px`, and `1280px` viewports in Light and Dark themes

---

## Project Structure

```text
bcom-career-hub/
├── .env.example                 # Frontend environment variable template
├── .gitignore                   # Excludes node_modules, dist, .env files, logs
├── index.html                   # SPA HTML entry point
├── package.json                 # Frontend scripts (dev, build, preview, test)
├── postcss.config.js
├── render.yaml                  # Render blueprint for static frontend + Node backend
├── tailwind.config.js
├── vite.config.js               # Manual chunk splitting + dev server port 5173
├── README.md
├── docs/
│   ├── COMPANY_LIBRARY_GUIDE.md
│   └── PHASE_8_TEST_REPORT.md   # Formula, responsive, security & QA report
├── server/
│   ├── .env.example             # Backend environment variable template
│   ├── package.json             # Backend scripts (start, dev, test)
│   ├── README.md
│   ├── src/
│   │   ├── app.js               # Express middleware & routes
│   │   ├── server.js            # Startup env check & HTTP listener
│   │   ├── config/              # env.js, gemini.js
│   │   ├── controllers/         # chatController.js
│   │   ├── middleware/          # rateLimiter.js, requestValidation.js, errorHandler.js
│   │   ├── routes/              # healthRoutes.js, chatRoutes.js
│   │   ├── services/            # santaService.js, contextBuilder.js, promptBuilder.js
│   │   └── utils/               # responseFormatter.js, sanitizeInput.js
│   └── tests/                   # chat.test.js, rateLimiter.test.js, validation.test.js
└── src/
    ├── App.jsx                  # Route table with React.lazy + Suspense
    ├── main.jsx
    ├── index.css
    ├── components/
    │   ├── Navbar.jsx, Footer.jsx, Breadcrumbs.jsx, RoleCard.jsx, ...
    │   ├── ai/                  # ChatWidget.jsx, ChatInput.jsx, ChatMessage.jsx, TypingIndicator.jsx
    │   ├── companies/           # Bank/Corporate statements, FinancialTrendCharts, CaseQuestionPanel
    │   ├── dashboard/           # KPI cards, ScoreTrendChart, DepartmentStrengthChart, Badges, WeakTopics, ...
    │   └── labs/                # LabShell.jsx, LabHeader.jsx, HintPanel.jsx, ScorePanel.jsx, ...
    ├── context/                 # AppContext.jsx (theme, savedRoleIds, lab scores)
    ├── data/                    # 30 structured JSON datasets (roles, departments, labs, companies, quiz, etc.)
    ├── hooks/                   # useSantaChat.js
    ├── pages/                   # Home, Departments, Roles, CareerFinder, Companies, DashboardPage, labs/* (19 labs)
    ├── services/                # aiChatService.js, aiContextService.js, dashboardStorage.js
    ├── tests/                   # 15 automated test suites covering Phases 3–8
    └── utils/                   # Pure formula engines, validation, CSV/PDF export, dashboard/* analytics
```

---

## Prerequisites

- **Node.js 20+** (verified on Node `v26.15.0`) and **npm**
- **Git**
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) *(optional — only needed if running SANTA AI live responses; the rest of the portal works standalone without an API key)*

---

## Installation & Setup

1. **Clone the repository and enter the project folder:**
   ```bash
   git clone <your-repository-url>
   cd bcom-career-hub
   ```

2. **Install frontend dependencies and configure frontend environment:**
   ```bash
   npm install
   cp .env.example .env
   ```
   *(On Windows PowerShell, use `Copy-Item .env.example .env`.)*

3. **Install backend dependencies and configure SANTA AI environment (optional for AI chat):**
   ```bash
   cd server
   npm install
   cp .env.example .env
   ```
   Open `server/.env` and replace `your_gemini_api_key` with your real Google Gemini API key. Return to the project root with `cd ..`.

---

## Environment Variables

Never commit real `.env` files or API keys to GitHub. `.gitignore` already ignores `.env`, `.env.local`, and `server/.env`.

### Frontend (`.env` at project root)

| Variable | Required | Purpose | Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | Optional (defaults to `http://localhost:5000` in dev) | Base URL of the Express SANTA AI backend | `http://localhost:5000` |

### Backend (`server/.env`)

| Variable | Required | Purpose | Example |
|---|---|---|---|
| `GEMINI_API_KEY` | **Required** for backend start | Google Gemini secret key (stays strictly server-side) | `your_gemini_api_key` |
| `GEMINI_MODEL` | Required | Supported Gemini text model ID | `gemini-2.5-flash` |
| `PORT` | Optional (injected by Render) | Express server port | `5000` |
| `NODE_ENV` | Recommended | `development` or `production` | `development` |
| `CLIENT_ORIGIN` | **Required** in production | Comma-separated allowed frontend origin(s) for CORS | `http://localhost:5173` |
| `RATE_LIMIT_WINDOW_MS` | Optional | Rate-limit rolling window in milliseconds | `60000` |
| `RATE_LIMIT_MAX` | Optional | Max requests per IP per window | `15` |
| `MAX_MESSAGE_LENGTH` | Optional | Maximum user prompt characters accepted | `4000` |
| `MAX_HISTORY_MESSAGES` | Optional | Maximum chat history turns forwarded | `12` |
| `GEMINI_TIMEOUT_MS` | Optional | Upstream Gemini timeout in milliseconds | `25000` |

---

## Local Development Commands

Run frontend and backend in **two separate terminals**:

**Terminal 1 — SANTA AI Express Backend (`server/`):**
```bash
cd server
npm start
# Or file-watching dev mode:
npm run dev
```
Verifies health at `GET http://localhost:5000/api/health`.

**Terminal 2 — Vite React Frontend (repository root):**
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

For previewing a production frontend build locally:
```bash
npm run build
npm run preview
```

---

## Testing Commands

Only the scripts actually defined in root `package.json` and `server/package.json` are listed below:

```bash
# Run all 50 frontend formula, ratio, modeling, security & dashboard unit tests (repository root)
npm test

# Build optimized production bundle into dist/ (repository root)
npm run build

# Run all 6 mocked backend HTTP, validation & rate-limit tests (inside server/)
cd server
npm test
```

> Note: Backend tests mock the Gemini provider cleanly so they run offline without consuming API quota. Live Gemini responses require valid credentials in `server/.env`.

---

## Financial Formula Notes

All calculations live as pure functions in `src/utils/` separate from React components:

- **Accounting Equation & Trial Balance:** $\text{Assets} = \text{Liabilities} + \text{Equity}$; every journal line requires $\text{Debit} = \text{Credit}$. Note: a balanced Trial Balance does not prove the absence of omission, commission, or principle errors.
- **Liquidity Ratios:**
  - $\text{Current Ratio} = \frac{\text{Current Assets}}{\text{Current Liabilities}}$
  - $\text{Quick Ratio} = \frac{\text{Current Assets} - \text{Inventory} - \text{Prepaid Expenses}}{\text{Current Liabilities}}$
- **Profitability & Solvency:** $\text{Net Profit Margin} = \frac{\text{Net Profit}}{\text{Revenue}} \times 100$; $\text{ROA} = \frac{\text{Net Profit}}{\text{Total Assets}} \times 100$; $\text{ROE} = \frac{\text{Net Profit}}{\text{Total Equity}} \times 100$; $\text{Debt-to-Equity} = \frac{\text{Debt}}{\text{Equity}}$ (division by zero safely yields `null` / `"Not available"`, never `NaN` or `Infinity`).
- **Banking Credit:** $\text{EMI} = \frac{P \cdot r \cdot (1+r)^n}{(1+r)^n - 1}$, $\text{FOIR} = \frac{\text{Existing EMIs} + \text{Proposed EMI}}{\text{Monthly Income}} \times 100$, $\text{LTV} = \frac{\text{Loan Amount}}{\text{Property Value}} \times 100$.
- **Supply Chain & Working Capital:** $\text{EOQ} = \sqrt{\frac{2DS}{H}}$, $\text{Reorder Point} = \text{Daily Demand} \times \text{Lead Time} + \text{Safety Stock}$, $\text{CCC} = \text{DIO} + \text{DSO} - \text{DPO}$.
- **Digital Marketing:** $\text{CTR} = \frac{\text{Clicks}}{\text{Impressions}} \times 100$, $\text{Conversion Rate} = \frac{\text{Conversions}}{\text{Clicks}} \times 100$, $\text{CPC} = \frac{\text{Spend}}{\text{Clicks}}$, $\text{CPA} = \frac{\text{Spend}}{\text{Conversions}}$, $\text{ROAS} = \frac{\text{Attributed Revenue}}{\text{Ad Spend}}$, $\text{ROI} = \frac{\text{Net Profit}}{\text{Total Cost}} \times 100$.
- **Three-Statement Model:** Indirect cash-flow linkage checks $\text{Total Assets} - (\text{Total Liabilities} + \text{Total Equity}) = 0$ without hidden balancing plugs.
- **Tax & Statutory Payroll Disclaimer:** Tax slabs (`src/data/taxRules.json`) and EPF/ESI/PT schedules (`src/data/payrollRules.json`) are configurable by financial year / effective date and labelled for educational simulation. Always verify statutory rates against official Indian Income Tax, GST Council, EPFO, ESIC, and State Government notifications before filing or advisory use.

---

## Company Library Data Information

- **Coverage:** 26 companies across 6 sectors (**Banking** 5, **IT & Technology** 5, **FMCG** 4, **Automobile & Manufacturing** 4, **Pharmaceuticals** 4, **Conglomerate/Energy/Telecom** 4) across **FY 2022–23**, **FY 2023–24**, and **FY 2024–25** (reported in `₹ Crore`).
- **Separate Reporting Formats:** Banks (`statementFormat: "bank"`) use Interest Earned/Expended, Advances, Deposits, NII, NIM, GNPA/NNPA, CASA, and CRAR; corporate firms use Ind AS Corporate Income Statements, Balance Sheets, and Cash Flow Statements. Cross-sector comparisons automatically show context warnings and avoid incompatible metrics.
- **Sample-Data Transparency:** Dataset values carry explicit source classification and `dataStatus` badges (`sample-data` / educational reference). Educational company statements are designed for financial literacy practice and must **not** be treated as official audited filings or investment advice.
- **CSV Exports:** Company profiles and comparisons export cleanly in RFC 4180 CSV format (`src/utils/csvExport.js`) with spreadsheet formula-injection neutralization (`=`, `+`, `@`, `\t`, non-numeric `-` prefixed safely).

---

## SANTA AI Configuration

- **Architecture:** Frontend `ChatWidget` calls `POST ${VITE_API_BASE_URL}/api/chat` -> Express server (`server/`) validates payload with Zod -> enforces IP rate limit -> attaches safe educational context and backend-enforced Hint-First pedagogy rules -> calls Google Gemini -> returns structured JSON `{ success, reply, sessionId, usage, disclaimer }`.
- **Security:** `GEMINI_API_KEY` never appears in frontend code, Vite environment variables, or error payloads. Upstream Gemini timeouts/quota failures return sanitized HTTP error codes (`RATE_LIMITED`, `API_UNAVAILABLE`, `TIMEOUT`) while keeping the rest of the portal fully functional.

---

## Student Dashboard Storage

The Student Dashboard (`/dashboard`) tracks progress strictly locally in the browser using `localStorage` (plus `sessionStorage` for active Career Finder quiz steps):

- `bcom_portal_dashboard_v1` — Student display name, preferences, recent activities log, Career Finder summary, and earned achievement badge timestamps.
- `bcom_career_lab_progress_v1` — Per-lab Easy/Medium/Hard best & latest scores, accuracy, hints used, and attempt history.
- `bcom_career_lab_state_v1` — Theme preference, saved role IDs, and overall score summary.
- `bcom_mock_exam_history_v1` & `bcom_mock_exam_active_v1` — Reload-safe authoritative exam deadline state and submitted scorecards.
- `bcom_company_case_progress_v1` — Completed company case question scores.

> **Important Privacy & Sync Notice:** Browser storage does **not** synchronise across devices or browsers, and clearing browser site data permanently erases saved progress. You can use **Reset Dashboard Analytics** (keeps Phase 3/4 lab scores) or **Reset All Learning Progress** inside Dashboard Settings at any time.

---

## Deployment Instructions (Render)

A ready-to-use Blueprint file [`render.yaml`](./render.yaml) is included at the repository root defining two Render services:

### 1. Backend Web Service (`bcom-career-lab-santa-api`)
- **Root Directory:** `server`
- **Runtime:** Node (`node src/server.js`)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `GEMINI_MODEL=gemini-2.5-flash`
  - `GEMINI_API_KEY` *(secret, set in Render Dashboard)*
  - `CLIENT_ORIGIN` *(exact deployed frontend URL, e.g., `https://bcom-career-lab-frontend.onrender.com` — never `*`)*

### 2. Frontend Static Site (`bcom-career-lab-frontend`)
- **Root Directory:** `.` (repository root)
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_BASE_URL` *(deployed Render backend URL, e.g., `https://bcom-career-lab-santa-api.onrender.com`)*
- **SPA Rewrite & Security Headers (already in `render.yaml`):**
  - Rewrite `/*` -> `/index.html` so direct links and browser refreshes on `/dashboard` or `/labs/:labId` never 404.
  - Headers `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.

---

## Troubleshooting

- **`npm install` fails or Node syntax errors:** Verify Node.js `v20+` (`node -v`). Delete `node_modules` and reinstall cleanly.
- **Backend exits on startup with configuration error:** Ensure `server/.env` exists and `GEMINI_API_KEY` is set to a valid key (not the placeholder `your_gemini_api_key`).
- **Frontend shows "SANTA AI is currently unavailable" / Network Error:** Confirm the backend is running on port `5000`, `VITE_API_BASE_URL` matches it, and `CLIENT_ORIGIN` in `server/.env` matches the frontend origin (`http://localhost:5173` in dev).
- **CORS blocked in browser console:** Check that `CLIENT_ORIGIN` has the exact scheme + domain without a trailing slash (e.g., `https://your-site.onrender.com`).
- **404 when refreshing a nested route on static hosting:** Ensure your static host rewrites `/*` to `/index.html` (configured automatically in `render.yaml`).
- **Saved Dashboard progress disappeared:** Switching browsers/devices or clearing browser site data wipes `localStorage`.

---

## Project Limitations

- **Browser-Only Storage:** Without a database or user login system, dashboard progress and saved roles remain tied to the current browser profile on one device.
- **Educational Sample Data:** Financial figures in `companies.json` / `company-financials.json`, tax rules, payroll schedules, and underwriting multipliers are educational models and require verification against official authorities for real-world decisions.
- **AI Dependency:** Live SANTA AI conversations require a running Express backend and active Google Gemini API quota; however, all labs, career assessments, company tools, and dashboard analytics work 100% offline/standalone.

---

## Future Improvements

- Optional student authentication + cloud database for cross-device progress sync
- Faculty / classroom assignment & cohort analytics view
- Automated verified XBRL / annual report ingestion pipeline for Company Library updates
- Downloadable completion certificates with QR verification
- Additional elective labs (IFRS / Ind AS consolidations, Derivatives & Options pricing)

---

## Contributing & License

Contributions, bug fixes, and dataset corrections are welcome via pull requests with unit tests (`npm test`) and production build verification (`npm run build`).

*Note: This repository currently does not include a separate open-source `LICENSE` file; check with the repository maintainer before redistributing.*
