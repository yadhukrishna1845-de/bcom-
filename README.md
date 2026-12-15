# Commercia — B.Com Career Discovery & Practice Lab Platform

Interactive web platform built for a **Bachelor of Commerce (B.Com)** Undergraduate Department.

## How to Run
- **Direct Browser Open:** Open `index.html` directly in Microsoft Edge or Google Chrome (zero build tools or servers required).
- **Local HTTP Server (Optional):** Run `powershell -ExecutionPolicy Bypass -File serve.ps1` and visit `http://localhost:8080/`.

## Deploy to Render.com (Free Static Site)
1. Push this folder (`bcom-career-hub`) to a GitHub or GitLab repository.
2. Log in to [Render Dashboard](https://dashboard.render.com/).
3. Click **New +** &rarr; **Blueprint** (recommended, uses `render.yaml` automatically) or **New +** &rarr; **Static Site**:
   - **Build Command:** *(leave blank)*
   - **Publish Directory:** `.`
4. Click **Deploy Static Site** — Render will host your platform globally over HTTPS.

## Implemented Modules
1. **Career Finder & Job Discovery Tool** (`js/components/career-finder.js`)
   - 6-question Interest & Skills Assessment computing personalized match scores across 28 roles
   - Multi-criteria Filter Explorer (search, department, skills, work style, minimum starting salary)
2. **Department & Job Role Explorer** (`js/components/explorer.js`, `js/data/departments.js`)
   - 5 core departments with distinct color accents and all **28 job roles**
   - Role Detail Modal with responsibilities, skills, certifications, 3-stage salary growth roadmap, and direct Lab launch
3. **17 Real-Time Practice Lab Modules** (`js/labs/*.js`, `js/data/labs-data.js`)
   - **Accounting & Finance (4):** Bookkeeping & Journal Ledger, GST & Income Tax Workbench, Financial Statement Ratio Analyzer, Audit Error-Spotting Challenge
   - **Banking & Insurance (4):** Loan & Credit Risk Simulator (FOIR/EMI), Branch Ops & Customer Advisory, Insurance Underwriting Calculator, Wealth Portfolio Builder
   - **Corporate & Management (3):** HR Resume Screening & Payroll Engine, B2B Sales Pitch & CRM Kanban Pipeline, Supply Chain EOQ & Vendor Matrix
   - **Government Sector (2):** Timed Mock Exam Engine (SSC CGL, RBI, RRB NTPC, State PSC) + CAG Audit & Commercial Tax Enforcement Case Lab
   - **Tech & Modern Roles (4):** BI Sales Dataset & KPI Dashboard, SAP FICO Transaction Flow Simulator, Digital Marketing ROI Planner, 3-Year DCF Financial Modeling Sandbox
4. **Student Dashboard** (`js/components/dashboard.js`, `js/state.js`)
   - `localStorage`-persisted XP, department progress bars, completed lab transcript, saved job roles, assessment summary, editable profile, and Print/PDF export
