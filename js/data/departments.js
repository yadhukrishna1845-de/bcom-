(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  const DEPARTMENTS = [
    {
      id: "accounting",
      name: "Accounting & Finance",
      shortName: "Accounting & Finance",
      icon: "₹",
      accent: "#059669",
      softBg: "#d1fae5",
      tagline: "Financial reporting, statutory audit, taxation, costing & corporate treasury.",
      overview: "The backbone of every business. B.Com graduates build strong careers in statutory accounting, GST & direct tax advisory, internal/external audit, management costing, and corporate FP&A.",
      labTitle: "Accounting, Tax & Audit Workbench",
      labSummary: "Practice double-entry bookkeeping, GSTR-3B & income tax computation, ratio analysis, and audit error detection.",
      roles: [
        {
          id: "acc-exec",
          title: "Accountant / Accounts Executive",
          deptId: "accounting",
          salaryRange: "₹3.0 – 5.5 LPA",
          minLPA: 3.0,
          maxLPA: 5.5,
          workStyle: "Corporate Office",
          summary: "Manage day-to-day general ledger entries, accounts payable/receivable, bank reconciliations, and month-end book closures.",
          responsibilities: [
            "Record sales, purchase, receipt, and payment vouchers in TallyPrime / Zoho Books / ERP.",
            "Perform monthly Bank Reconciliation Statements (BRS) and vendor ledger scrutiny.",
            "Prepare monthly GST working sheets and TDS deduction summaries.",
            "Assist Finance Manager with Trial Balance finalization and schedules."
          ],
          skills: ["TallyPrime", "MS Excel", "Journal & Ledger", "GST Basics", "TDS Compliance"],
          certifications: ["TallyPrime Professional", "ICAI Certificate in Accounting Technicians (CAT)", "Advanced Excel for Finance"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Accounts Executive", pay: "₹3.0 – 5.5 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior Accountant / Team Lead", pay: "₹6.5 – 10 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Finance & Accounts Manager", pay: "₹12 – 20 LPA" }
          ],
          traits: { numbers: 5, compliance: 4, tech: 2, client: 2, exam: 1, corporate: 3 }
        },
        {
          id: "jr-auditor",
          title: "Junior Auditor / Audit Assistant",
          deptId: "accounting",
          salaryRange: "₹3.5 – 6.5 LPA",
          minLPA: 3.5,
          maxLPA: 6.5,
          workStyle: "Hybrid / Client-Site",
          summary: "Verify financial records, test internal controls, perform vouching and verification, and ensure statutory compliance with Ind AS & Companies Act.",
          responsibilities: [
            "Execute vouching of cash/bank transactions and verification of fixed assets & inventory.",
            "Perform analytical review of Trial Balance variances and audit sampling.",
            "Identify misstatement risks, unrecorded liabilities, and internal control gaps.",
            "Draft audit working papers and compliance checklists for Audit Managers."
          ],
          skills: ["Auditing Standards", "Accounting Principles", "MS Excel", "Risk Sampling", "Ind AS Basics"],
          certifications: ["CA Intermediate / Articleship", "ACCA", "Certified Internal Auditor (CIA) Prep"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Audit Assistant / Associate", pay: "₹3.5 – 6.5 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior Audit Associate", pay: "₹7.5 – 13 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Statutory / Internal Audit Manager", pay: "₹15 – 28 LPA" }
          ],
          traits: { numbers: 5, compliance: 5, tech: 2, client: 3, exam: 2, corporate: 3 }
        },
        {
          id: "tax-gst",
          title: "Tax Consultant / GST Executive",
          deptId: "accounting",
          salaryRange: "₹3.6 – 6.8 LPA",
          minLPA: 3.6,
          maxLPA: 6.8,
          workStyle: "Client-Facing / Office",
          summary: "Advise businesses on GST filings, Input Tax Credit (ITC) reconciliation, TDS returns, and Income Tax computations under Old & New regimes.",
          responsibilities: [
            "Prepare and file GSTR-1, GSTR-3B, and GSTR-2B ITC reconciliations accurately.",
            "Compute advance tax, TDS (24Q/26Q), and corporate/individual Income Tax returns.",
            "Draft replies to GST/Income Tax department scrutiny notices.",
            "Monitor changes in CBIC circulars, HSN codes, and Finance Act amendments."
          ],
          skills: ["GST Filing", "Income Tax Act", "TDS Returns", "GSTR-2B Reconciliation", "Client Advisory"],
          certifications: ["GST Practitioner Certification", "NISM / Tax Return Preparer", "CA / LL.B (Tax Specialization)"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "GST / Tax Executive", pay: "₹3.6 – 6.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Tax Consultant / Assistant Manager", pay: "₹7.5 – 13 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Indirect / Direct Tax Manager", pay: "₹15 – 26 LPA" }
          ],
          traits: { numbers: 4, compliance: 5, tech: 2, client: 4, exam: 2, corporate: 3 }
        },
        {
          id: "fin-analyst",
          title: "Financial Analyst",
          deptId: "accounting",
          salaryRange: "₹4.5 – 8.5 LPA",
          minLPA: 4.5,
          maxLPA: 8.5,
          workStyle: "Corporate Office",
          summary: "Analyze P&L statements, cash flows, and financial ratios to support budgeting, forecasting, and strategic capital allocation decisions.",
          responsibilities: [
            "Build monthly MIS packs, variance reports (Budget vs Actual), and ratio dashboards.",
            "Evaluate company liquidity, solvency, profitability, and working capital cycles.",
            "Prepare 3-statement financial projections and unit-economics models.",
            "Present insights to CFO and business unit heads."
          ],
          skills: ["Financial Ratios", "MS Excel", "FP&A", "Financial Statements", "Business Communication"],
          certifications: ["CFA Level 1", "FMVA (CFI)", "ACCA / US CMA"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Junior Financial Analyst", pay: "₹4.5 – 8.5 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior FP&A Analyst", pay: "₹9 – 15 LPA" },
            { stage: "Senior (6+ Yrs)", role: "FP&A Manager / VP Finance", pay: "₹18 – 35 LPA" }
          ],
          traits: { numbers: 5, compliance: 2, tech: 4, client: 2, exam: 2, corporate: 5 }
        },
        {
          id: "cost-acc",
          title: "Cost Accountant",
          deptId: "accounting",
          salaryRange: "₹4.2 – 7.5 LPA",
          minLPA: 4.2,
          maxLPA: 7.5,
          workStyle: "Corporate / Plant",
          summary: "Determine product/service unit costs, control manufacturing variances, establish standard costing, and optimize profitability.",
          responsibilities: [
            "Calculate Bill of Materials (BOM), overhead absorption rates, and break-even points.",
            "Conduct standard vs actual cost variance analysis (material, labour, overhead).",
            "Assist management in SKU pricing decisions and cost-reduction initiatives.",
            "Maintain cost records as per Companies (Cost Records & Audit) Rules."
          ],
          skills: ["Cost Accounting", "Variance Analysis", "MS Excel", "Inventory Valuation", "ERP Costing"],
          certifications: ["ICMAI (CMA India)", "US CMA", "Lean Six Sigma Green Belt"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Costing Executive / CMA Trainee", pay: "₹4.2 – 7.5 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Plant Cost Controller", pay: "₹8.5 – 14 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Head of Costing & Commercial", pay: "₹16 – 28 LPA" }
          ],
          traits: { numbers: 5, compliance: 3, tech: 3, client: 1, exam: 3, corporate: 4 }
        },
        {
          id: "payroll-exec",
          title: "Bookkeeper / Payroll Executive",
          deptId: "accounting",
          salaryRange: "₹2.8 – 4.8 LPA",
          minLPA: 2.8,
          maxLPA: 4.8,
          workStyle: "Corporate / Remote-Friendly",
          summary: "Maintain clean cloud books, process monthly employee salaries, statutory PF/ESIC/PT deductions, and issue Form 16.",
          responsibilities: [
            "Process monthly payroll runs including overtime, reimbursements, and leave encashment.",
            "Compute PF, ESIC, Professional Tax, and Salary TDS accurately.",
            "Maintain global or domestic client books using QuickBooks, Xero, or Tally.",
            "Resolve employee salary queries and generate payslips & Form 16."
          ],
          skills: ["Payroll Compliance", "PF & ESIC", "Bookkeeping", "Tally / QuickBooks", "MS Excel"],
          certifications: ["Certified Payroll Specialist", "Intuit QuickBooks ProAdvisor", "HR & Payroll Compliance Diploma"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Bookkeeper / Payroll Executive", pay: "₹2.8 – 4.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Payroll Lead / Global Bookkeeper", pay: "₹5.5 – 9 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Payroll & Compliance Manager", pay: "₹10 – 16 LPA" }
          ],
          traits: { numbers: 4, compliance: 4, tech: 3, client: 2, exam: 1, corporate: 3 }
        }
      ]
    },
    {
      id: "banking",
      name: "Banking & Insurance",
      shortName: "Banking & Insurance",
      icon: "🏦",
      accent: "#1d4ed8",
      softBg: "#dbeafe",
      tagline: "Retail & corporate banking, credit underwriting, risk scoring, and wealth advisory.",
      overview: "One of the largest recruiters of B.Com students across public-sector banks, private banks, NBFCs, life/general insurers, and wealth management firms.",
      labTitle: "Banking, Credit & Wealth Lab",
      labSummary: "Evaluate loan FOIR/CIBIL risk, handle branch KYC/advisory cases, price insurance policies, and build client portfolios.",
      roles: [
        {
          id: "bank-po",
          title: "Bank Probationary Officer (PO)",
          deptId: "banking",
          salaryRange: "₹6.5 – 11.0 LPA",
          minLPA: 6.5,
          maxLPA: 11.0,
          workStyle: "Branch / Govt-PSU Bank",
          summary: "Officer-cadre managerial role in public/private banks overseeing branch operations, credit appraisal, customer service, and business growth.",
          responsibilities: [
            "Supervise branch cash, clearing, remittances (NEFT/RTGS), and KYC/AML compliance.",
            "Appraise retail and MSME loan proposals and verify borrower financials.",
            "Approve daily banking vouchers and handle escalated customer grievances.",
            "Cross-sell deposits, insurance, and government financial inclusion schemes."
          ],
          skills: ["Banking Operations", "Credit Appraisal", "KYC & AML", "Quantitative Aptitude", "Customer Advisory"],
          certifications: ["IBPS PO / SBI PO Exam", "JAIIB & CAIIB (IIBF)", "NISM Series V-A"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Probationary Officer (Scale I)", pay: "₹6.5 – 11 LPA" },
            { stage: "Mid (3–6 Yrs)", role: "Branch Manager (Scale II/III)", pay: "₹12 – 18 LPA" },
            { stage: "Senior (7+ Yrs)", role: "Chief Manager / AGM", pay: "₹20 – 32 LPA" }
          ],
          traits: { numbers: 4, compliance: 4, tech: 2, client: 4, exam: 5, corporate: 3 }
        },
        {
          id: "bank-clerk",
          title: "Bank Clerk / Cash Officer",
          deptId: "banking",
          salaryRange: "₹3.8 – 5.8 LPA",
          minLPA: 3.8,
          maxLPA: 5.8,
          workStyle: "Branch Operations",
          summary: "Frontline banking specialist managing teller transactions, account opening, cheque clearing, passbook updates, and customer support.",
          responsibilities: [
            "Handle cash deposits, withdrawals, demand drafts, and end-of-day vault balancing.",
            "Verify KYC documents (PAN, Aadhaar, OVD) for new savings/current accounts.",
            "Process cheque clearing (CTS), stop-payment requests, and NEFT/RTGS forms.",
            "Ensure zero cash discrepancy and courteous counter service."
          ],
          skills: ["Cash Handling", "KYC Verification", "Customer Service", "Core Banking (CBS)", "Accuracy"],
          certifications: ["IBPS Clerk / SBI Clerk", "IIBF Certificate in Banking", "DB&F (Diploma in Banking & Finance)"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Single Window Operator / Clerk", pay: "₹3.8 – 5.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior Associate / Head Cashier", pay: "₹6 – 8.5 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Scale I Officer (Internal Promotion)", pay: "₹10 – 15 LPA" }
          ],
          traits: { numbers: 3, compliance: 4, tech: 2, client: 4, exam: 4, corporate: 2 }
        },
        {
          id: "rel-mgr",
          title: "Relationship Manager",
          deptId: "banking",
          salaryRange: "₹4.2 – 8.0 LPA",
          minLPA: 4.2,
          maxLPA: 8.0,
          workStyle: "Client-Facing / Field",
          summary: "Acquire and deepen High-Net-Worth (HNI) and corporate banking relationships through deposits, loans, and financial product advisory.",
          responsibilities: [
            "Manage a portfolio of priority banking clients and grow CASA/AUM balances.",
            "Conduct financial health checkups and pitch suitable loans, cards, and investments.",
            "Coordinate with credit and operations teams for fast loan/account turnaround.",
            "Maintain high client retention and regulatory suitability disclosures."
          ],
          skills: ["Client Advisory", "Communication", "Financial Products", "Sales Pipeline", "KYC & Compliance"],
          certifications: ["NISM Series V-A (Mutual Funds)", "IRDAI Specified Person", "Certified Private Banker"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Assistant Relationship Manager", pay: "₹4.2 – 8.0 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Priority / Burgundy RM", pay: "₹9 – 16 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Cluster Head / Private Banking VP", pay: "₹18 – 34 LPA" }
          ],
          traits: { numbers: 3, compliance: 2, tech: 2, client: 5, exam: 1, corporate: 5 }
        },
        {
          id: "credit-analyst",
          title: "Credit Analyst / Loan Officer",
          deptId: "banking",
          salaryRange: "₹4.5 – 8.5 LPA",
          minLPA: 4.5,
          maxLPA: 8.5,
          workStyle: "Corporate / Hub Office",
          summary: "Assess borrower creditworthiness using CIBIL scores, FOIR, DSCR, bank statement cash flows, and collateral valuation before sanctioning loans.",
          responsibilities: [
            "Analyze ITRs, audited financials, GST returns, and 12-month bank statements.",
            "Compute FOIR, Debt-Service Coverage Ratio (DSCR), and Loan-to-Value (LTV).",
            "Prepare Credit Appraisal Memorandums (CAM) with risk mitigants and covenants.",
            "Monitor post-disbursement early warning signals to prevent NPAs."
          ],
          skills: ["Credit Risk", "Financial Ratios", "FOIR & DSCR", "Financial Statements", "MS Excel"],
          certifications: ["Moody's Credit Risk Certification", "IIBF Certified Credit Professional", "CFA Level 1"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Credit Analyst / Loan Officer", pay: "₹4.5 – 8.5 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Credit Manager (MSME / Corporate)", pay: "₹9.5 – 16 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Chief Risk / Regional Credit Head", pay: "₹18 – 35 LPA" }
          ],
          traits: { numbers: 5, compliance: 4, tech: 3, client: 2, exam: 2, corporate: 4 }
        },
        {
          id: "ins-underwriter",
          title: "Insurance Underwriter",
          deptId: "banking",
          salaryRange: "₹3.8 – 6.8 LPA",
          minLPA: 3.8,
          maxLPA: 6.8,
          workStyle: "Corporate Office",
          summary: "Evaluate life, health, and commercial insurance proposals, assess mortality/morbidity/property risk, and determine premium loadings and policy terms.",
          responsibilities: [
            "Review medical reports, financial income proofs, age, and occupational hazards.",
            "Apply actuarial rate tables, BMI/smoker loadings, and policy exclusions.",
            "Decide standard acceptance, rated-up counter-offer, postponement, or decline.",
            "Ensure strict adherence to IRDAI underwriting guidelines and anti-fraud checks."
          ],
          skills: ["Risk Assessment", "Insurance Math", "IRDAI Regulations", "Analytical Thinking", "Attention to Detail"],
          certifications: ["III Licentiate / Associate (Insurance Institute of India)", "IRDAI Underwriting Module", "CII Award"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Junior Underwriter", pay: "₹3.8 – 6.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior Underwriter / Team Lead", pay: "₹7.5 – 13 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Chief Underwriting Officer", pay: "₹16 – 30 LPA" }
          ],
          traits: { numbers: 4, compliance: 5, tech: 2, client: 2, exam: 2, corporate: 4 }
        },
        {
          id: "wealth-advisor",
          title: "Investment / Wealth Advisor",
          deptId: "banking",
          salaryRange: "₹4.0 – 8.2 LPA",
          minLPA: 4.0,
          maxLPA: 8.2,
          workStyle: "Client-Facing / Hybrid",
          summary: "Design goal-based asset allocations across mutual funds, bonds, equities, and insurance tailored to each investor's risk profile.",
          responsibilities: [
            "Conduct client risk profiling, goal mapping (retirement, education), and cash-flow planning.",
            "Construct diversified portfolios balancing equity alpha, fixed-income stability, and tax efficiency.",
            "Review portfolio rebalancing triggers and benchmark performance quarterly.",
            "Educate clients on SIP discipline, expense ratios, and market volatility."
          ],
          skills: ["Asset Allocation", "Mutual Funds & Equity", "Client Advisory", "Financial Planning", "Communication"],
          certifications: ["NISM Series V-A & X-A/X-B (SEBI RIA)", "CFP (Certified Financial Planner)", "NCFM Modules"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Associate Wealth Advisor", pay: "₹4.0 – 8.2 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior Wealth Manager", pay: "₹9 – 17 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Principal Investment Advisor / Director", pay: "₹20 – 40+ LPA" }
          ],
          traits: { numbers: 4, compliance: 3, tech: 2, client: 5, exam: 2, corporate: 5 }
        }
      ]
    },
    {
      id: "corporate",
      name: "Corporate & Management",
      shortName: "Corporate & Mgmt",
      icon: "🏢",
      accent: "#d97706",
      softBg: "#fef3c7",
      tagline: "People operations, B2B revenue growth, business operations, procurement & supply chain.",
      overview: "Dynamic business-facing roles ideal for B.Com students who enjoy teamwork, negotiation, people management, vendor coordination, and operational execution.",
      labTitle: "Corporate Operations & HR Simulation",
      labSummary: "Screen candidate resumes, compute statutory payroll, close B2B CRM deals, and optimize procurement & inventory EOQ.",
      roles: [
        {
          id: "bde",
          title: "Business Development Executive (BDE)",
          deptId: "corporate",
          salaryRange: "₹3.5 – 7.0 LPA (+ Incentives)",
          minLPA: 3.5,
          maxLPA: 7.0,
          workStyle: "Client-Facing / Field",
          summary: "Drive company revenue by qualifying B2B/B2C leads, pitching value propositions, managing CRM pipelines, and closing commercial contracts.",
          responsibilities: [
            "Prospect target accounts via LinkedIn, outbound outreach, and industry referrals.",
            "Conduct discovery calls, present tailored product demos, and handle pricing objections.",
            "Maintain accurate deal stages, forecasts, and follow-ups inside CRM.",
            "Negotiate commercial terms and hand over closed accounts smoothly to Delivery."
          ],
          skills: ["Communication", "B2B Sales & Pitching", "CRM Pipeline", "Negotiation", "Market Research"],
          certifications: ["HubSpot Inbound Sales Certification", "LinkedIn B2B Sales Foundations", "Google Digital Garage"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Business Development Executive", pay: "₹3.5 – 7.0 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Account Manager / BDM", pay: "₹8 – 15 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Head of Sales / VP Growth", pay: "₹18 – 35 LPA" }
          ],
          traits: { numbers: 2, compliance: 1, tech: 2, client: 5, exam: 1, corporate: 5 }
        },
        {
          id: "hr-exec",
          title: "HR Executive / Recruiter",
          deptId: "corporate",
          salaryRange: "₹3.2 – 5.8 LPA",
          minLPA: 3.2,
          maxLPA: 5.8,
          workStyle: "Corporate Office",
          summary: "Manage end-to-end talent acquisition, resume screening, onboarding, payroll coordination, and employee engagement policies.",
          responsibilities: [
            "Screen resumes against job descriptions, schedule interviews, and manage ATS pipelines.",
            "Coordinate campus drives, offer letters, background verification, and Day-1 onboarding.",
            "Verify monthly attendance, leave records, and statutory PF/ESIC payroll inputs.",
            "Support performance appraisals and HR compliance audits."
          ],
          skills: ["Talent Screening", "Payroll & Compliance", "Communication", "MS Excel", "HR Operations"],
          certifications: ["SHRM-CP Prep / HRCI", "LinkedIn Recruiter Certification", "Diploma in Labour Laws & Payroll"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "HR Executive / Talent Specialist", pay: "₹3.2 – 5.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "HR Business Partner (HRBP)", pay: "₹7 – 12 LPA" },
            { stage: "Senior (6+ Yrs)", role: "HR Lead / People Operations Head", pay: "₹15 – 26 LPA" }
          ],
          traits: { numbers: 2, compliance: 3, tech: 2, client: 5, exam: 1, corporate: 5 }
        },
        {
          id: "ops-exec",
          title: "Operations Executive",
          deptId: "corporate",
          salaryRange: "₹3.2 – 5.6 LPA",
          minLPA: 3.2,
          maxLPA: 5.6,
          workStyle: "Corporate / Hybrid",
          summary: "Ensure seamless daily business execution, SLA adherence, SOP tracking, vendor coordination, and cross-functional process efficiency.",
          responsibilities: [
            "Monitor daily operational KPIs, turnaround times (TAT), and SLA dashboards.",
            "Coordinate between finance, warehouse, customer success, and vendor teams.",
            "Identify workflow bottlenecks and document Standard Operating Procedures (SOPs).",
            "Handle operational escalations and weekly leadership MIS reporting."
          ],
          skills: ["Process Optimization", "MS Excel", "SLA Tracking", "Vendor Coordination", "Problem Solving"],
          certifications: ["Lean Six Sigma Yellow/Green Belt", "Google Project Management Certificate", "Operations Analytics"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Operations Executive", pay: "₹3.2 – 5.6 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Assistant Operations Manager", pay: "₹6.5 – 11 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Head of Business Operations", pay: "₹14 – 25 LPA" }
          ],
          traits: { numbers: 3, compliance: 3, tech: 3, client: 3, exam: 1, corporate: 5 }
        },
        {
          id: "supply-chain",
          title: "Supply Chain / Logistics Coordinator",
          deptId: "corporate",
          salaryRange: "₹3.5 – 6.2 LPA",
          minLPA: 3.5,
          maxLPA: 6.2,
          workStyle: "Hub / Plant / Office",
          summary: "Optimize inventory levels, warehouse dispatches, freight scheduling, and reorder points so stock flows smoothly without stockouts.",
          responsibilities: [
            "Track inbound/outbound shipments, e-Way bills, and 3PL carrier performance.",
            "Calculate safety stock, Reorder Points (ROP), and Economic Order Quantities (EOQ).",
            "Reconcile physical warehouse inventory with ERP stock ledgers.",
            "Minimize freight cost per unit and late-delivery penalties."
          ],
          skills: ["Inventory Management", "EOQ & Forecasting", "MS Excel", "Logistics & Freight", "ERP Basics"],
          certifications: ["CII Certified Supply Chain Executive", "APICS CPIM Foundations", "SAP MM Basics"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Logistics / Supply Chain Coordinator", pay: "₹3.5 – 6.2 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Supply Chain Planner", pay: "₹7.5 – 13 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Supply Chain Manager", pay: "₹15 – 26 LPA" }
          ],
          traits: { numbers: 4, compliance: 2, tech: 3, client: 3, exam: 1, corporate: 5 }
        },
        {
          id: "procurement",
          title: "Procurement Executive",
          deptId: "corporate",
          salaryRange: "₹3.6 – 6.4 LPA",
          minLPA: 3.6,
          maxLPA: 6.4,
          workStyle: "Corporate Office",
          summary: "Source raw materials and services, float RFQs, evaluate supplier quotes on cost/quality/lead-time, and issue Purchase Orders.",
          responsibilities: [
            "Issue Request for Quotations (RFQs) and build vendor comparison matrices.",
            "Negotiate unit pricing, credit days, defect penalties, and delivery SLAs.",
            "Generate Purchase Orders (POs) and coordinate 3-way matching with Accounts Payable.",
            "Maintain approved vendor master lists and track cost-savings KPIs."
          ],
          skills: ["Vendor Negotiation", "Cost Comparison", "Purchase Orders", "MS Excel", "Contract Basics"],
          certifications: ["CIPS Level 2/3 Diploma", "Certified Purchasing Professional (CPP)", "SAP Ariba / MM Basics"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Junior Buyer / Procurement Executive", pay: "₹3.6 – 6.4 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Category Procurement Specialist", pay: "₹7.5 – 13 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Head of Procurement / Sourcing", pay: "₹16 – 28 LPA" }
          ],
          traits: { numbers: 4, compliance: 3, tech: 2, client: 4, exam: 1, corporate: 5 }
        }
      ]
    },
    {
      id: "government",
      name: "Government Sector",
      shortName: "Government Sector",
      icon: "🏛️",
      accent: "#be123c",
      softBg: "#ffe4e6",
      tagline: "Prestigious civil, regulatory, audit, railway, central bank & PSU commerce careers.",
      overview: "B.Com students hold a natural advantage in public-sector commerce exams like SSC CGL (AAO), RBI Grade B, State Commercial Tax, Railways Accounts, and Maharatna PSU Finance Trainee drives.",
      labTitle: "Govt Mock Exam & Audit Case Lab",
      labSummary: "Take real-time timed mocks (SSC CGL, RRB NTPC, RBI, State PSC) with negative marking and solve CAG/Commercial Tax cases.",
      roles: [
        {
          id: "it-inspector",
          title: "Income Tax Inspector (SSC CGL)",
          deptId: "government",
          salaryRange: "₹7.5 – 10.5 LPA (Pay Level 7)",
          minLPA: 7.5,
          maxLPA: 10.5,
          workStyle: "Government / PSU",
          summary: "Group-B non-gazetted officer under CBDT responsible for tax assessment scrutiny, TDS verification, intelligence gathering, and recovery.",
          responsibilities: [
            "Assist Assistant/Deputy Commissioners in scrutiny assessment of ITRs and financial statements.",
            "Verify TDS compliance, tax evasion intelligence, and field verification reports.",
            "Conduct recovery proceedings and represent department data in appellate filings.",
            "Draft statutory notices and assessment working notes."
          ],
          skills: ["Income Tax Act", "Quantitative Aptitude", "General Awareness", "Reasoning", "Accounting Scrutiny"],
          certifications: ["SSC CGL (Tier I & Tier II)", "Departmental Promotion Exams (ITO)"],
          roadmap: [
            { stage: "Entry (0–4 Yrs)", role: "Income Tax Inspector (Level 7)", pay: "₹7.5 – 10.5 LPA" },
            { stage: "Mid (5–9 Yrs)", role: "Income Tax Officer (ITO - Gazetted)", pay: "₹11 – 15 LPA" },
            { stage: "Senior (10+ Yrs)", role: "Assistant Commissioner (ACIT)", pay: "₹16 – 24 LPA" }
          ],
          traits: { numbers: 4, compliance: 5, tech: 1, client: 2, exam: 5, corporate: 1 }
        },
        {
          id: "cag-aao",
          title: "Assistant Audit Officer / CAG Auditor (SSC CGL)",
          deptId: "government",
          salaryRange: "₹8.2 – 11.5 LPA (Pay Level 8 Gazetted)",
          minLPA: 8.2,
          maxLPA: 11.5,
          workStyle: "Government / Field Audit",
          summary: "Only Group-B Gazetted post via SSC CGL—conducts compliance, financial, and performance audits of central/state ministries and PSUs under CAG.",
          responsibilities: [
            "Audit government expenditure against General Financial Rules (GFR) and sanctions.",
            "Examine tender files, PSU balance sheets, and public project fund utilization.",
            "Draft Audit Paras and Inspection Reports (IRs) highlighting financial irregularities.",
            "Lead field audit parties across government departments."
          ],
          skills: ["Govt Accounting & GFR", "Financial Audit", "Economics & Commerce", "Quantitative Aptitude", "Report Drafting"],
          certifications: ["SSC CGL (Tier I + Tier II + AAO Paper)", "SAS Departmental Exam"],
          roadmap: [
            { stage: "Entry (0–4 Yrs)", role: "Assistant Audit Officer (Level 8)", pay: "₹8.2 – 11.5 LPA" },
            { stage: "Mid (5–9 Yrs)", role: "Audit Officer (Level 9/10)", pay: "₹12 – 17 LPA" },
            { stage: "Senior (10+ Yrs)", role: "Senior Audit Officer", pay: "₹18 – 26 LPA" }
          ],
          traits: { numbers: 5, compliance: 5, tech: 1, client: 2, exam: 5, corporate: 1 }
        },
        {
          id: "rrb-jaa",
          title: "Junior Accounts Assistant (Railways - RRB NTPC)",
          deptId: "government",
          salaryRange: "₹4.8 – 6.8 LPA (Pay Level 5)",
          minLPA: 4.8,
          maxLPA: 6.8,
          workStyle: "Government / Railway HQ",
          summary: "Manage Indian Railways zonal expenditure billing, contractor bill passing, salary/pension accounting, and internal check.",
          responsibilities: [
            "Scrutinize vendor/contractor bills against railway work orders and measurement books.",
            "Process staff salary, TA/DA claims, PF, and pension disbursements.",
            "Maintain zonal accounting ledgers and reconcile suspense heads.",
            "Ensure strict compliance with Indian Railway Accounts Code."
          ],
          skills: ["Accounting Basics", "Bill Scrutiny", "Reasoning & Math", "Typing Proficiency", "General Awareness"],
          certifications: ["RRB NTPC Graduate Exam", "Appendix II-A / III Departmental Exams"],
          roadmap: [
            { stage: "Entry (0–3 Yrs)", role: "Junior Accounts Assistant (Level 5)", pay: "₹4.8 – 6.8 LPA" },
            { stage: "Mid (4–8 Yrs)", role: "Accounts Assistant / Section Officer", pay: "₹7.5 – 11 LPA" },
            { stage: "Senior (9+ Yrs)", role: "Senior Section Officer / AFA", pay: "₹12 – 18 LPA" }
          ],
          traits: { numbers: 4, compliance: 4, tech: 1, client: 1, exam: 5, corporate: 1 }
        },
        {
          id: "rbi-officer",
          title: "RBI Assistant / Grade B Officer",
          deptId: "government",
          salaryRange: "₹7.5 – 16.5 LPA",
          minLPA: 7.5,
          maxLPA: 16.5,
          workStyle: "Central Bank / Policy",
          summary: "Serve India's central bank in banking supervision, currency management, monetary policy support, foreign exchange, and financial inclusion.",
          responsibilities: [
            "Monitor scheduled commercial bank compliance, liquidity ratios (CRR/SLR), and risk.",
            "Manage currency issue, government debt operations, and FEMA compliance.",
            "Analyze macroeconomic indicators, inflation trends, and credit growth.",
            "Prepare regulatory inspection briefs and policy notes."
          ],
          skills: ["Economics & Finance", "RBI & Banking Policy", "Quantitative Aptitude", "English Writing", "Data Interpretation"],
          certifications: ["RBI Assistant / RBI Grade B Exam", "JAIIB / CAIIB"],
          roadmap: [
            { stage: "Entry (0–3 Yrs)", role: "RBI Assistant / Manager (Grade B)", pay: "₹7.5 – 16.5 LPA" },
            { stage: "Mid (4–8 Yrs)", role: "Assistant General Manager (Grade C)", pay: "₹18 – 25 LPA" },
            { stage: "Senior (9+ Yrs)", role: "Deputy General Manager / GM", pay: "₹26 – 38 LPA" }
          ],
          traits: { numbers: 5, compliance: 5, tech: 2, client: 2, exam: 5, corporate: 2 }
        },
        {
          id: "cto-psc",
          title: "Commercial Tax Officer (State PSC)",
          deptId: "government",
          salaryRange: "₹6.8 – 10.2 LPA",
          minLPA: 6.8,
          maxLPA: 10.2,
          workStyle: "Government / State Enforcement",
          summary: "Administer State GST and commercial tax laws, verify e-Way bills, inspect business tax returns, and prevent state revenue leakage.",
          responsibilities: [
            "Scrutinize SGST returns, ITC claims, and dealer registration verifications.",
            "Conduct e-Way bill checks, transit verification, and penalty assessments u/s 129.",
            "Hold quasi-judicial assessment hearings and issue reasoned tax orders.",
            "Track sector-wise state tax revenue targets."
          ],
          skills: ["SGST & Tax Law", "Financial Scrutiny", "State GK & Polity", "Analytical Writing", "Compliance"],
          certifications: ["State PSC Combined Civil Services (PCS)", "Departmental GST Law Training"],
          roadmap: [
            { stage: "Entry (0–4 Yrs)", role: "Commercial Tax Officer (CTO)", pay: "₹6.8 – 10.2 LPA" },
            { stage: "Mid (5–9 Yrs)", role: "Assistant Commissioner (State Tax)", pay: "₹11 – 15 LPA" },
            { stage: "Senior (10+ Yrs)", role: "Joint Commissioner (Commercial Tax)", pay: "₹16 – 24 LPA" }
          ],
          traits: { numbers: 4, compliance: 5, tech: 1, client: 3, exam: 5, corporate: 1 }
        },
        {
          id: "psu-trainee",
          title: "PSU Finance / Accounts Trainee",
          deptId: "government",
          salaryRange: "₹8.5 – 14.0 LPA",
          minLPA: 8.5,
          maxLPA: 14.0,
          workStyle: "PSU Corporate / Plant",
          summary: "Executive finance cadre across Maharatna/Navratna PSUs (NTPC, ONGC, BHEL, IOCL, Coal India) handling treasury, capex, and Ind AS reporting.",
          responsibilities: [
            "Manage capex project evaluations, vendor bank guarantees, and tender finance vetting.",
            "Prepare Ind AS quarterly/annual financial statements for CAG audit.",
            "Handle PSU working capital, treasury investments, and GST/TDS compliances.",
            "Coordinate statutory and cost audits at plant/corporate headquarters."
          ],
          skills: ["Ind AS & Costing", "Financial Management", "Taxation", "Aptitude & Domain Test", "MS Excel"],
          certifications: ["CA / CMA / MBA Finance + PSU Exam", "B.Com + PSU Accounts Officer Test"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Finance Executive Trainee (E1/E2)", pay: "₹8.5 – 14 LPA" },
            { stage: "Mid (3–7 Yrs)", role: "Senior Finance Officer (E3/E4)", pay: "₹15 – 22 LPA" },
            { stage: "Senior (8+ Yrs)", role: "DGM / GM (Finance)", pay: "₹24 – 36 LPA" }
          ],
          traits: { numbers: 5, compliance: 4, tech: 2, client: 2, exam: 4, corporate: 3 }
        }
      ]
    },
    {
      id: "tech",
      name: "Tech & Modern Roles",
      shortName: "Tech & Modern",
      icon: "⚡",
      accent: "#6d28d9",
      softBg: "#ede9fe",
      tagline: "High-growth digital commerce, ERP consulting, BI analytics & financial modeling.",
      overview: "Combine your B.Com domain foundation with short-term certifications (3–6 months) in Power BI, SQL, SAP FICO, Digital Marketing, or Financial Modeling to unlock modern high-growth careers.",
      labTitle: "Tech, ERP & Analytics Sandbox",
      labSummary: "Build KPI BI dashboards, execute SAP FICO T-codes, optimize digital ad ROAS, and model a live 3-year DCF spreadsheet.",
      roles: [
        {
          id: "bus-analyst",
          title: "Business Analyst / Data Analyst",
          deptId: "tech",
          salaryRange: "₹4.8 – 9.0 LPA",
          minLPA: 4.8,
          maxLPA: 9.0,
          workStyle: "Hybrid / Tech Office",
          summary: "Transform commercial datasets into executive KPI dashboards, cohort insights, and revenue optimization recommendations using SQL, Excel, and BI.",
          responsibilities: [
            "Clean, slice, and analyze sales, margin, and customer retention datasets.",
            "Build interactive Power BI / Tableau KPI dashboards for leadership reviews.",
            "Define business requirements (BRD/FRD) bridging finance teams and engineers.",
            "Run root-cause analysis on regional revenue dips or margin compression."
          ],
          skills: ["MS Excel & Pivot", "Power BI / Tableau", "SQL Basics", "KPI Storytelling", "Business Acumen"],
          certifications: ["Microsoft Power BI Data Analyst (PL-300)", "Google Data Analytics Certificate", "SQL for Business"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Junior Business / Data Analyst", pay: "₹4.8 – 9.0 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Senior Business Analyst", pay: "₹10 – 17 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Analytics Manager / Product Lead", pay: "₹18 – 32 LPA" }
          ],
          traits: { numbers: 5, compliance: 2, tech: 5, client: 3, exam: 1, corporate: 4 }
        },
        {
          id: "sap-fico",
          title: "SAP FICO Consultant",
          deptId: "tech",
          salaryRange: "₹5.0 – 9.5 LPA",
          minLPA: 5.0,
          maxLPA: 9.5,
          workStyle: "Hybrid / Consulting",
          summary: "Configure and support SAP Finance (FI) & Controlling (CO) enterprise modules, automating GL, Accounts Payable, Accounts Receivable, and Cost Centers.",
          responsibilities: [
            "Configure company codes, chart of accounts, posting keys, and document types.",
            "Support Procure-to-Pay (MM-FI) and Order-to-Cash (SD-FI) accounting integrations.",
            "Troubleshoot SAP T-code posting errors (FB50, FB60, F-53, FB70, F-28) for finance users.",
            "Document functional specs for GST/e-Invoicing and custom financial reports."
          ],
          skills: ["SAP FICO", "GL / AP / AR Flows", "Accounting Concepts", "ERP Troubleshooting", "Documentation"],
          certifications: ["SAP Certified Associate — S/4HANA Finance", "SAP FICO Functional Bootcamp"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Associate SAP FICO Consultant", pay: "₹5.0 – 9.5 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "SAP S/4HANA Functional Consultant", pay: "₹11 – 19 LPA" },
            { stage: "Senior (6+ Yrs)", role: "SAP Finance Solution Architect", pay: "₹22 – 40 LPA" }
          ],
          traits: { numbers: 4, compliance: 4, tech: 5, client: 3, exam: 1, corporate: 4 }
        },
        {
          id: "dig-mktg",
          title: "Digital Marketing Executive",
          deptId: "tech",
          salaryRange: "₹3.5 – 6.8 LPA",
          minLPA: 3.5,
          maxLPA: 6.8,
          workStyle: "Hybrid / Agency / Startup",
          summary: "Plan and optimize paid performance ads, SEO funnels, and email campaigns while measuring CAC, CTR, conversion rates, and ROAS.",
          responsibilities: [
            "Allocate ad budgets across Google Search, Meta Ads, SEO, and CRM email loops.",
            "Track Cost Per Acquisition (CAC), Click-Through Rate (CTR), and Return on Ad Spend (ROAS).",
            "Run A/B tests on ad creatives, landing pages, and audience cohorts.",
            "Present weekly funnel ROI and unit-economics reports."
          ],
          skills: ["Performance Marketing", "Google & Meta Ads", "ROI & ROAS Math", "SEO Basics", "Google Analytics"],
          certifications: ["Google Ads Search & Measurement", "Meta Certified Digital Marketing Associate", "HubSpot Content/SEO"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Digital Marketing Executive", pay: "₹3.5 – 6.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Performance Marketing Manager", pay: "₹8 – 15 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Head of Growth Marketing", pay: "₹16 – 30 LPA" }
          ],
          traits: { numbers: 3, compliance: 1, tech: 5, client: 4, exam: 1, corporate: 4 }
        },
        {
          id: "ecom-ops",
          title: "E-Commerce Operations Specialist",
          deptId: "tech",
          salaryRange: "₹3.6 – 6.8 LPA",
          minLPA: 3.6,
          maxLPA: 6.8,
          workStyle: "Hybrid / D2C & Marketplace",
          summary: "Manage marketplace storefronts (Amazon, Flipkart, Shopify), catalog pricing, marketplace settlement reconciliations, and order fulfillment KPIs.",
          responsibilities: [
            "Optimize product listings, pricing promotions, and marketplace ad visibility.",
            "Reconcile marketplace payouts, commission fees, TCS/GST, and return (RTO) losses.",
            "Track inventory aging, warehouse SLA breaches, and Buy-Box win rates.",
            "Analyze SKU contribution margin after shipping and return costs."
          ],
          skills: ["Marketplace Ops", "Payout Reconciliation", "MS Excel", "Catalog & Pricing", "Customer Metrics"],
          certifications: ["Amazon Seller / Flipkart Marketplace Ops", "Shopify Foundations", "E-Commerce Analytics Certificate"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "E-Commerce Ops Specialist", pay: "₹3.6 – 6.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Marketplace / Category Manager", pay: "₹8 – 14 LPA" },
            { stage: "Senior (6+ Yrs)", role: "Head of D2C & E-Commerce", pay: "₹16 – 28 LPA" }
          ],
          traits: { numbers: 4, compliance: 2, tech: 4, client: 3, exam: 1, corporate: 5 }
        },
        {
          id: "fin-modeling",
          title: "Financial Modeling Analyst",
          deptId: "tech",
          salaryRange: "₹5.0 – 9.8 LPA",
          minLPA: 5.0,
          maxLPA: 9.8,
          workStyle: "Corporate / Advisory",
          summary: "Build dynamic Excel valuation models (DCF, LBO, Comparable Companies), scenario sensitivities, and investor pitch decks for IB, PE, and corporate M&A.",
          responsibilities: [
            "Construct linked 3-statement models (Income Statement, Balance Sheet, Cash Flow).",
            "Compute Free Cash Flow to Firm (FCFF), WACC, Terminal Value, and Enterprise Value.",
            "Run sensitivity tables across revenue growth, EBITDA margin, and discount rates.",
            "Prepare investment memos and valuation summaries."
          ],
          skills: ["DCF & Valuation", "Advanced Excel Formulas", "3-Statement Modeling", "Corporate Finance", "Attention to Detail"],
          certifications: ["FMVA (Corporate Finance Institute)", "Wall Street Prep Financial Modeling", "CFA Level 1"],
          roadmap: [
            { stage: "Entry (0–2 Yrs)", role: "Financial Modeling / Valuation Analyst", pay: "₹5.0 – 9.8 LPA" },
            { stage: "Mid (3–5 Yrs)", role: "Investment Banking / M&A Associate", pay: "₹12 – 22 LPA" },
            { stage: "Senior (6+ Yrs)", role: "VP Corporate Finance / PE", pay: "₹25 – 50+ LPA" }
          ],
          traits: { numbers: 5, compliance: 2, tech: 5, client: 2, exam: 2, corporate: 4 }
        }
      ]
    }
  ];

  const ALL_ROLES = DEPARTMENTS.flatMap((d) =>
    d.roles.map((r) => ({
      ...r,
      deptName: d.name,
      deptShortName: d.shortName,
      deptAccent: d.accent,
      deptSoftBg: d.softBg
    }))
  );

  const QUIZ_QUESTIONS = [
    {
      id: "q1",
      question: "Which type of classroom commerce subject do you genuinely enjoy most?",
      options: [
        { label: "Financial Accounting, Auditing & Income Tax / GST", desc: "Balancing ledgers, tax laws, and audit checks", weights: { numbers: 2, compliance: 2 } },
        { label: "Banking, Financial Markets & Risk Management", desc: "Loans, interest rates, credit & wealth portfolios", weights: { numbers: 1, client: 2, compliance: 1 } },
        { label: "Human Resource, Marketing & Business Management", desc: "People, negotiations, operations & vendor deals", weights: { client: 2, corporate: 2 } },
        { label: "Quantitative Aptitude, Economics & Polity Prep", desc: "Competitive exams, public policy & govt service", weights: { exam: 3, compliance: 1 } },
        { label: "Excel Analytics, ERP Systems & Digital Commerce", desc: "Dashboards, formulas, SAP & online business", weights: { tech: 3, numbers: 1 } }
      ]
    },
    {
      id: "q2",
      question: "What kind of day-to-day work environment energizes you?",
      options: [
        { label: "Structured corporate finance or CA/audit firm", desc: "Deep focus on accuracy, compliance & reports", weights: { numbers: 2, compliance: 2, corporate: 1 } },
        { label: "Client-facing advisory & relationship building", desc: "Meetings, pitches, helping customers make decisions", weights: { client: 3, corporate: 1 } },
        { label: "Prestigious government ministry, PSU or central bank", desc: "Job stability, statutory authority & public impact", weights: { exam: 3, compliance: 2 } },
        { label: "Fast-paced tech, startup or analytics team", desc: "Dashboards, digital tools, rapid experimentation", weights: { tech: 3, corporate: 1 } }
      ]
    },
    {
      id: "q3",
      question: "How comfortable are you working heavily with numbers, spreadsheets, and financial statements?",
      options: [
        { label: "Love it — give me Balance Sheets, ratios & formulas all day", desc: "High numerical & analytical comfort", weights: { numbers: 3, tech: 1 } },
        { label: "Good with practical business numbers & targets", desc: "Balanced analytical & operational comfort", weights: { numbers: 1, corporate: 2 } },
        { label: "Prefer working with people, communication & strategy", desc: "Stronger interpersonal & qualitative focus", weights: { client: 3, corporate: 1 } }
      ]
    },
    {
      id: "q4",
      question: "Are you willing to prepare for competitive government exams (6–14 months post-B.Com)?",
      options: [
        { label: "Yes, definitely — SSC CGL, RBI, IBPS PO or State PSC is my goal", desc: "Ready for dedicated aptitude & GA prep", weights: { exam: 4 } },
        { label: "Open to banking PO/Clerk or PSU exams alongside job prep", desc: "Moderately interested in exam routes", weights: { exam: 2, compliance: 1 } },
        { label: "No — I want campus placements or short-term skill certs right away", desc: "Prefer direct corporate / tech entry", weights: { corporate: 2, tech: 2 } }
      ]
    },
    {
      id: "q5",
      question: "Which skill would you most like to master in the next 90 days?",
      options: [
        { label: "TallyPrime, GST Return Filing & Statutory Audit", desc: "Core accounting & tax execution", weights: { numbers: 2, compliance: 2 } },
        { label: "Credit Risk (FOIR/DSCR), Underwriting & Wealth Allocation", desc: "Banking & financial advisory toolkit", weights: { client: 2, numbers: 1, compliance: 1 } },
        { label: "HR Payroll, B2B Sales CRM & Supply Chain EOQ", desc: "Corporate execution & management", weights: { corporate: 3, client: 1 } },
        { label: "Power BI, SAP FICO, Digital Ad ROI & DCF Modeling", desc: "High-demand tech-commerce stack", weights: { tech: 4 } }
      ]
    },
    {
      id: "q6",
      question: "When solving a business problem, what is your natural instinct?",
      options: [
        { label: "Check the rules, compliance, and audit trail for errors", desc: "Detail-first & regulatory mindset", weights: { compliance: 3, numbers: 1 } },
        { label: "Slice the dataset to spot trends, KPIs, and unit economics", desc: "Data-driven & modeling mindset", weights: { tech: 2, numbers: 2 } },
        { label: "Talk to stakeholders, negotiate, and align people", desc: "Relationship & execution mindset", weights: { client: 2, corporate: 2 } },
        { label: "Evaluate risk vs return before committing capital", desc: "Credit & portfolio mindset", weights: { numbers: 2, client: 1, compliance: 1 } }
      ]
    }
  ];

  window.BComApp.DEPARTMENTS = DEPARTMENTS;
  window.BComApp.ALL_ROLES = ALL_ROLES;
  window.BComApp.QUIZ_QUESTIONS = QUIZ_QUESTIONS;
})();
