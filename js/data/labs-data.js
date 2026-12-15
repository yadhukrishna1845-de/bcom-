(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  // Registry of all 22 lab modules (17 interactive simulators + 5 110-Q banks) across 5 departments
  const LAB_MODULES = [
    // 1. Accounting & Finance (5)
    { id: "acc-ledger", deptId: "accounting", title: "Bookkeeping & Ledger Simulator", short: "Journal & Ledger", maxScore: 100 },
    { id: "acc-tax", deptId: "accounting", title: "GST & Income Tax Workbench", short: "GST & Tax Return", maxScore: 100 },
    { id: "acc-ratios", deptId: "accounting", title: "Financial Statement Ratio Analyzer", short: "Ratio Analyzer", maxScore: 100 },
    { id: "acc-audit", deptId: "accounting", title: "Audit Error-Spotting Challenge", short: "Audit Challenge", maxScore: 100 },
    { id: "accounting-qbank", deptId: "accounting", title: "Accounting & Finance (110-Q Practical Bank)", short: "110+ Practical Qs", maxScore: 100 },

    // 2. Banking & Insurance (5)
    { id: "bank-loan", deptId: "banking", title: "Loan Approval & Credit Risk Simulator", short: "Credit Risk Sim", maxScore: 100 },
    { id: "bank-ops", deptId: "banking", title: "Banking Operations & Advisory Desk", short: "Branch & RM Desk", maxScore: 100 },
    { id: "bank-ins", deptId: "banking", title: "Insurance Underwriting Calculator", short: "Underwriting Calc", maxScore: 100 },
    { id: "bank-wealth", deptId: "banking", title: "Wealth Portfolio Builder", short: "Wealth Portfolio", maxScore: 100 },
    { id: "banking-qbank", deptId: "banking", title: "Banking & Insurance (110-Q Practical Bank)", short: "110+ Practical Qs", maxScore: 100 },

    // 3. Corporate & Management (4)
    { id: "corp-hr", deptId: "corporate", title: "HR Resume Screening & Payroll Engine", short: "HR & Payroll", maxScore: 100 },
    { id: "corp-crm", deptId: "corporate", title: "B2B Sales Pitch & CRM Pipeline", short: "B2B CRM Tracker", maxScore: 100 },
    { id: "corp-scm", deptId: "corporate", title: "Inventory & Supply Chain Procurement", short: "Supply Chain & EOQ", maxScore: 100 },
    { id: "corporate-qbank", deptId: "corporate", title: "Corporate & Management (110-Q Practical Bank)", short: "110+ Practical Qs", maxScore: 100 },

    // 4. Government Sector (3)
    { id: "gov-mock", deptId: "government", title: "Timed Mock Exam (SSC / RRB / RBI / PSC)", short: "Timed Mock Exam", maxScore: 100 },
    { id: "gov-case", deptId: "government", title: "CAG Audit & Commercial Tax Case Lab", short: "CAG & Tax Cases", maxScore: 100 },
    { id: "government-qbank", deptId: "government", title: "Government Sector (110-Q Practical Bank)", short: "110+ Practical Qs", maxScore: 100 },

    // 5. Tech & Modern Roles (5)
    { id: "tech-bi", deptId: "tech", title: "Dataset Analysis & KPI Dashboard Builder", short: "BI KPI Dashboard", maxScore: 100 },
    { id: "tech-sap", deptId: "tech", title: "SAP FICO Transaction Flow Simulator", short: "SAP FICO Lab", maxScore: 100 },
    { id: "tech-mktg", deptId: "tech", title: "Digital Marketing Campaign & ROI Planner", short: "Digital Ads & ROI", maxScore: 100 },
    { id: "tech-model", deptId: "tech", title: "Live Financial Modeling Spreadsheet", short: "DCF Model Sandbox", maxScore: 100 },
    { id: "tech-qbank", deptId: "tech", title: "Tech & Modern Roles (110-Q Practical Bank)", short: "110+ Practical Qs", maxScore: 100 }
  ];

  // -------------------- LAB 1 DATA --------------------
  const ACCOUNTING_DATA = {
    vouchers: [
      {
        id: "v1",
        date: "01-Apr",
        narration: "Started business with Cash ₹5,00,000 introduced by proprietor.",
        debitAccount: "Cash A/c",
        creditAccount: "Capital A/c",
        amount: 500000
      },
      {
        id: "v2",
        date: "05-Apr",
        narration: "Purchased Office Laptop for ₹60,000 via NEFT (Bank).",
        debitAccount: "Office Equipment A/c",
        creditAccount: "Bank A/c",
        amount: 60000
      },
      {
        id: "v3",
        date: "10-Apr",
        narration: "Sold consulting services on credit to Apex Traders for ₹1,00,000 (excl. GST).",
        debitAccount: "Apex Traders (Debtor) A/c",
        creditAccount: "Sales / Revenue A/c",
        amount: 100000
      },
      {
        id: "v4",
        date: "15-Apr",
        narration: "Paid Office Rent ₹25,000 by cheque.",
        debitAccount: "Rent Expense A/c",
        creditAccount: "Bank A/c",
        amount: 25000
      },
      {
        id: "v5",
        date: "30-Apr",
        narration: "Staff Salary ₹40,000 accrued for April (not yet paid).",
        debitAccount: "Salary Expense A/c",
        creditAccount: "Salary Payable A/c",
        amount: 40000
      }
    ],
    accountOptions: [
      "Cash A/c",
      "Bank A/c",
      "Capital A/c",
      "Office Equipment A/c",
      "Apex Traders (Debtor) A/c",
      "Sales / Revenue A/c",
      "Rent Expense A/c",
      "Salary Expense A/c",
      "Salary Payable A/c"
    ],
    auditItems: [
      {
        id: "aud1",
        voucherNo: "JV-104",
        entry: "Purchased Delivery Van ₹6,50,000 — debited to 'Vehicle Repair & Maintenance A/c'",
        isError: true,
        correctFix: "Reclassify ₹6,50,000 from Repair Expense to Fixed Asset (Motor Vehicles A/c) & charge depreciation.",
        options: [
          "No error — vehicle costs are always revenue expenses.",
          "Reclassify ₹6,50,000 from Repair Expense to Fixed Asset (Motor Vehicles A/c) & charge depreciation.",
          "Reverse the entry completely against Capital A/c."
        ],
        explanation: "Capital expenditure (acquiring a fixed asset) wrongly booked as revenue expense understates profit and assets."
      },
      {
        id: "aud2",
        voucherNo: "PV-219",
        entry: "Paid ₹50,000 Audit Fee to CA firm — TDS u/s 194J (10% = ₹5,000) NOT deducted.",
        isError: true,
        correctFix: "Record TDS Payable ₹5,000 u/s 194J (10% on professional fees > ₹30,000) & recover/deposit.",
        options: [
          "Record TDS Payable ₹5,000 u/s 194J (10% on professional fees > ₹30,000) & recover/deposit.",
          "No TDS applies to CA professional fees under ₹1,00,000.",
          "Deduct 1% GST instead of TDS."
        ],
        explanation: "Section 194J mandates 10% TDS on professional fees exceeding ₹30,000 in a financial year; non-deduction attracts 30% expense disallowance u/s 40(a)(ia)."
      },
      {
        id: "aud3",
        voucherNo: "SV-088",
        entry: "Cash Sales ₹18,000 deposited into Bank on same day — Dr. Bank ₹18,000 / Cr. Sales ₹18,000.",
        isError: false,
        correctFix: "Valid Entry — no rectification needed.",
        options: [
          "Valid Entry — no rectification needed.",
          "Should be credited to Debtors A/c.",
          "Duplicate entry error."
        ],
        explanation: "Clean transaction supported by bank deposit slip and sales invoice."
      },
      {
        id: "aud4",
        voucherNo: "JV-305",
        entry: "12-Month Fire Insurance Policy ₹24,000 paid on 01-Jan (FY ends 31-Mar) — full ₹24,000 charged to FY expense.",
        isError: true,
        correctFix: "Recognize ₹18,000 (9 months: Apr–Dec) as Prepaid Insurance Asset and ₹6,000 (Jan–Mar) as current FY expense.",
        options: [
          "Valid under cash-basis accounting for companies.",
          "Recognize ₹18,000 (9 months: Apr–Dec) as Prepaid Insurance Asset and ₹6,000 (Jan–Mar) as current FY expense.",
          "Capitalize full ₹24,000 as Goodwill."
        ],
        explanation: "Accrual concept (AS-1 / Ind AS 1) requires matching only 3 months (₹6,000) to the current year and deferring ₹18,000 as Prepaid Insurance."
      },
      {
        id: "aud5",
        voucherNo: "PV-412",
        entry: "Vendor invoice #INV-778 paid twice on 14-Mar and 19-Mar for ₹32,000 each against single GRN.",
        isError: true,
        correctFix: "Raise debit note / vendor recovery claim of ₹32,000 for duplicate payment.",
        options: [
          "Treat second payment as advance tax.",
          "Raise debit note / vendor recovery claim of ₹32,000 for duplicate payment.",
          "Valid if vendor agrees next year."
        ],
        explanation: "3-way matching (PO + GRN + Invoice) flags duplicate vendor disbursement of ₹32,000 requiring immediate recovery."
      }
    ]
  };

  // -------------------- LAB 2 DATA --------------------
  const BANKING_DATA = {
    loanCases: [
      {
        id: "loan1",
        applicant: "Meera Textiles Pvt. Ltd. (MSME Working Capital)",
        loanType: "MSME Cash Credit — ₹25,00,000",
        monthlyNetIncome: 220000,
        existingEmis: 45000,
        proposedEmi: 52000,
        cibil: 765,
        dscr: 1.58,
        ltv: 62,
        notes: "3 yrs audited profit, zero cheque bounces, GST filings regular, factory collateral valued at ₹40L.",
        expectedDecision: "Approve",
        rationale: "FOIR is 44.1% (<50% threshold), CIBIL 765 (>720), DSCR 1.58x (>1.25x benchmark), and LTV 62% (<75%). Strong credit."
      },
      {
        id: "loan2",
        applicant: "Rohan Verma (Unsecured Personal Loan)",
        loanType: "Personal Loan — ₹8,00,000",
        monthlyNetIncome: 62000,
        existingEmis: 24000,
        proposedEmi: 18500,
        cibil: 618,
        dscr: 0.95,
        ltv: 0,
        notes: "2 credit card DPD (30+ days) in last 6 months; total EMIs exceed 68% of take-home pay.",
        expectedDecision: "Reject",
        rationale: "FOIR is 68.5% (severely over-leveraged >55% norm), CIBIL 618 (<680), and recent DPD delinquency flags high default probability."
      },
      {
        id: "loan3",
        applicant: "Priya & Karthik Nair (Joint Home Loan)",
        loanType: "Home Loan — ₹45,00,000",
        monthlyNetIncome: 155000,
        existingEmis: 28000,
        proposedEmi: 39000,
        cibil: 742,
        dscr: 1.32,
        ltv: 84,
        notes: "Salaried MNC employees with clean repayment track; property LTV at 84% slightly exceeds standard 80% norm.",
        expectedDecision: "Approve with Conditions",
        rationale: "FOIR is healthy at 43.2% and CIBIL is 742, but LTV is 84%. Sanction subject to borrower bringing extra 4% down payment (LTV <= 80%)."
      }
    ],
    advisoryScenarios: [
      {
        id: "adv1",
        title: "Urgent Large Vendor Settlement (₹4,50,000)",
        prompt: "A corporate current-account client needs to transfer ₹4,50,000 immediately with guaranteed real-time gross settlement.",
        options: [
          "Advise RTGS (Real Time Gross Settlement), which supports ₹2,00,000+ high-value real-time transfers.",
          "Advise IMPS because RTGS minimum limit is ₹10,00,000.",
          "Advise issuing an outstation post-dated cheque for instant credit."
        ],
        correctIdx: 0,
        explanation: "RTGS has a minimum threshold of ₹2,00,000 with no upper cap and settles 24x7 in real time."
      },
      {
        id: "adv2",
        title: "KYC / AML Red Flag at Branch Counter",
        prompt: "A walk-in customer tries to deposit ₹9,80,000 in cash across multiple split transactions of ₹48,000 each without PAN.",
        options: [
          "Accept the deposits silently to avoid losing customer goodwill.",
          "Flag as structuring / smurfing under PMLA AML rules, insist on PAN (mandatory >= ₹50,000 cash), and escalate STR review.",
          "Convert cash into gold coins at the branch."
        ],
        correctIdx: 1,
        explanation: "Splitting cash deposits just below ₹50,000 to evade PAN reporting is classic 'smurfing' under PMLA/KYC AML norms."
      },
      {
        id: "adv3",
        title: "Senior Citizen Capital Safety Advisory",
        prompt: "A 66-year-old retired teacher wants steady monthly income with minimal capital volatility for ₹15,00,000 retirement corpus.",
        options: [
          "Put 100% into Small-Cap Equity Mutual Funds for highest return.",
          "Recommend Senior Citizens Savings Scheme (SCSS) + High-rated FD / Short-Duration Debt Ladder.",
          "Recommend intraday F&O options trading."
        ],
        correctIdx: 1,
        explanation: "Suitability & fiduciary duty prioritize capital preservation and predictable income for retirees over volatile equity."
      },
      {
        id: "adv4",
        title: "Dishonoured Cheque Legal Action",
        prompt: "A borrower's EMI cheque bounces with reason 'Insufficient Funds'. Within how many days of bank return memo must a legal demand notice be sent under Section 138 NI Act?",
        options: [
          "Within 30 days of receiving the cheque return memo.",
          "Within 180 days.",
          "No notice is required before filing a criminal complaint."
        ],
        correctIdx: 0,
        explanation: "Under Section 138 of the Negotiable Instruments Act, the payee must send a written demand notice within 30 days of receiving the dishonour memo."
      }
    ],
    insuranceCases: [
      {
        id: "ins1",
        applicant: "Siddharth Rao, Age 29 | Non-Smoker | Software Exec | BMI 23.1 | Sum Assured ₹1 Cr Term",
        age: 29, smoker: false, bmi: 23.1, hazard: "low", sumAssuredLakhs: 100,
        baseRatePerLakh: 95,
        expectedDecision: "Standard Acceptance"
      },
      {
        id: "ins2",
        applicant: "Vikram Patel, Age 44 | Smoker (10/day) | Commercial Driver | BMI 29.5 | Sum Assured ₹50L Term",
        age: 44, smoker: true, bmi: 29.5, hazard: "high", sumAssuredLakhs: 50,
        baseRatePerLakh: 195,
        expectedDecision: "Rated-Up (Loading Applied)"
      }
    ],
    wealthProfiles: [
      {
        id: "wp1",
        name: "Raghav (Age 26, Aggressive Growth)",
        goal: "Wealth creation over 12+ years; high risk tolerance",
        targetEquityMin: 65, targetEquityMax: 80,
        targetDebtMin: 10, targetDebtMax: 25,
        targetGoldMin: 5, targetGoldMax: 15,
        targetLiquidMin: 5, targetLiquidMax: 15
      },
      {
        id: "wp2",
        name: "Sunita (Age 62, Capital Preservation)",
        goal: "Steady retirement cash flow; low volatility",
        targetEquityMin: 10, targetEquityMax: 25,
        targetDebtMin: 50, targetDebtMax: 70,
        targetGoldMin: 5, targetGoldMax: 15,
        targetLiquidMin: 10, targetLiquidMax: 25
      }
    ]
  };

  // -------------------- LAB 3 DATA --------------------
  const CORPORATE_DATA = {
    candidates: [
      {
        id: "cand1",
        name: "Ananya Iyer",
        degree: "B.Com (Hons) — 8.4 CGPA",
        skills: ["MS Excel", "TallyPrime", "GST", "Reconciliation"],
        experience: "6-month CA firm internship",
        expectedCTC: "₹4.2 LPA",
        noticeDays: 0,
        fit: true,
        reason: "Strong commerce & Excel/GST fit, immediate joiner, within ₹4.5 LPA budget."
      },
      {
        id: "cand2",
        name: "Kunal Deshmukh",
        degree: "B.Com (General) — 7.6 CGPA",
        skills: ["SAP FICO Basics", "MS Excel", "AP/AR Billing", "Communication"],
        experience: "1 year Accounts Ops Associate",
        expectedCTC: "₹4.4 LPA",
        noticeDays: 15,
        fit: true,
        reason: "Hands-on AP/AR & Excel operations fit with 15-day notice inside ₹4.5 LPA cap."
      },
      {
        id: "cand3",
        name: "Rohit Malhotra",
        degree: "B.Com — 6.4 CGPA",
        skills: ["Canva", "Event Hosting"],
        experience: "No finance/ops internship",
        expectedCTC: "₹6.5 LPA",
        noticeDays: 60,
        fit: false,
        reason: "Lacks core Excel/accounting skills and CTC expectation exceeds ₹4.5 LPA budget."
      },
      {
        id: "cand4",
        name: "Sneha Kulkarni",
        degree: "B.A. History — 7.1 CGPA",
        skills: ["Content Writing", "Social Media"],
        experience: "1 year Blogging",
        expectedCTC: "₹4.0 LPA",
        noticeDays: 30,
        fit: false,
        reason: "Mismatch with Commerce / Accounts & Operations JD requirements."
      }
    ],
    crmLeads: [
      { id: "lead1", company: "Zenith Logistics Ltd", dealValue: 320000, stage: "Lead", pitchQuestion: "Client says: 'Your ERP software fee is 15% higher than a local vendor.' Best B2B response?", options: ["Drop price immediately by 25% before checking margin.", "Quantify ROI: show how automated GST & e-Way reconciliation saves ₹5.5L/year in staff hours & penalties.", "Say our price is non-negotiable and end the call."], bestIdx: 1 },
      { id: "lead2", company: "Nova Retail Chain", dealValue: 480000, stage: "Qualified", pitchQuestion: "CFO asks: 'How long will finance team onboarding take during peak Q4?'", options: ["Offer phased 14-day sandbox rollout with dedicated SAP/finance migration support.", "Tell them to pause all billing for 2 months.", "Promise 1-hour setup without testing."], bestIdx: 0 },
      { id: "lead3", company: "Kaveri Pharma", dealValue: 250000, stage: "Proposal", pitchQuestion: "Procurement asks for 90-day credit terms on annual subscription.", options: ["Offer 30-day standard terms or 5% early-pay discount on upfront annual settlement.", "Agree to 180 days with zero contract.", "Refuse to send a formal proposal."], bestIdx: 0 }
    ],
    vendors: [
      { id: "venA", name: "Alpha Packaging Co.", unitPrice: 92, leadTimeDays: 5, defectPct: 1.2, creditDays: 45, scoreNote: "Best total landed cost & reliable lead time." },
      { id: "venB", name: "Beta LowCost Traders", unitPrice: 85, leadTimeDays: 14, defectPct: 6.5, creditDays: 0, scoreNote: "Cheapest sticker price, but 6.5% defect rate + 14-day lag causes stockouts." },
      { id: "venC", name: "Gamma Express Supply", unitPrice: 98, leadTimeDays: 3, defectPct: 0.8, creditDays: 30, scoreNote: "Fastest delivery, slightly higher unit price." }
    ]
  };

  // -------------------- LAB 4 DATA --------------------
  const GOVERNMENT_DATA = {
    exams: {
      "SSC CGL": {
        name: "SSC CGL (Tier II / AAO & Tax Inspector)",
        positiveMark: 3,
        negativeMark: 1,
        durationSec: 360,
        questions: [
          { id: "ssc1", topic: "Commerce & Accounting", q: "Under Accrual Concept, outstanding salary at year-end is shown on the:", opts: ["Assets side only", "Debit of P&L and Liabilities side of Balance Sheet", "Credit of Trading A/c", "Cash Flow Investing Activities"], ans: 1, exp: "Outstanding expense is debited to Salary A/c (P&L) and recorded as a Current Liability." },
          { id: "ssc2", topic: "CAG / AAO", q: "Who is the constitutional head of the Indian Audit and Accounts Department under Article 148?", opts: ["Finance Secretary", "RBI Governor", "Comptroller and Auditor General (CAG)", "NITI Aayog Chairman"], ans: 2, exp: "Article 148 establishes the Comptroller and Auditor General (CAG) of India." },
          { id: "ssc3", topic: "Income Tax", q: "Which section of the Income Tax Act provides deductions for life insurance, PPF, and ELSS up to ₹1,50,000 under the Old Regime?", opts: ["Section 80C", "Section 80D", "Section 24(b)", "Section 10(14)"], ans: 0, exp: "Section 80C covers PPF, ELSS, LIC, NSC, and tuition fees up to ₹1.5L (Old Regime)." },
          { id: "ssc4", topic: "Quantitative Aptitude", q: "A trader marks goods 25% above cost price and allows a 10% discount. What is his net profit %?", opts: ["15%", "12.5%", "10%", "14%"], ans: 1, exp: "SP = 1.25 * 0.90 = 1.125 CP => 12.5% profit." },
          { id: "ssc5", topic: "Economics", q: "Fiscal Deficit equals:", opts: ["Revenue Expenditure minus Revenue Receipts", "Total Expenditure minus Total Receipts excluding Borrowings", "Primary Deficit minus Interest Payments", "GDP minus Net Exports"], ans: 1, exp: "Fiscal deficit reflects total borrowing requirements of the government." },
          { id: "ssc6", topic: "Reasoning", q: "Find the next number in the series: 7, 14, 28, 56, ?", opts: ["84", "96", "112", "120"], ans: 2, exp: "Each term doubles: 56 × 2 = 112." }
        ]
      },
      "RBI": {
        name: "RBI Assistant / Grade B (Phase I Pattern)",
        positiveMark: 1,
        negativeMark: 0.25,
        durationSec: 300,
        questions: [
          { id: "rbi1", topic: "Monetary Policy", q: "The interest rate at which RBI lends overnight funds to commercial banks against government securities is called:", opts: ["Reverse Repo Rate", "Repo Rate", "Bank Deposit Rate", "CRR"], ans: 1, exp: "Repo Rate is the policy repurchase rate for short-term liquidity injection by RBI." },
          { id: "rbi2", topic: "Banking Regulation", q: "Cash Reserve Ratio (CRR) must be maintained by scheduled commercial banks with RBI in the form of:", opts: ["Gold bullion", "Approved Corporate Bonds", "Cash balances with RBI", "Equity shares"], ans: 2, exp: "CRR is a percentage of NDTL kept as cash reserve with RBI (earns no interest)." },
          { id: "rbi3", topic: "Financial Markets", q: "Treasury Bills (T-Bills) issued by the Government of India have maximum maturity of:", opts: ["91 days", "182 days", "364 days", "5 years"], ans: 2, exp: "GoI T-Bills are short-term money market instruments of 91, 182, and 364 days." },
          { id: "rbi4", topic: "Quantitative Aptitude", q: "If ₹10,000 earns 10% p.a. compound interest for 2 years, what is the compound interest?", opts: ["₹2,000", "₹2,100", "₹2,200", "₹1,900"], ans: 1, exp: "10,000 × (1.1^2 - 1) = ₹2,100." },
          { id: "rbi5", topic: "Banking Law", q: "KYC norms in Indian banks are issued by RBI under powers of:", opts: ["Prevention of Money Laundering Act (PMLA) & Banking Regulation Act", "SEBI Act 1992", "FEMA Section 40 only", "IRDAI Act"], ans: 0, exp: "KYC/AML directions derive from PMLA 2002 and Section 35A of BR Act 1949." }
        ]
      },
      "RRB NTPC": {
        name: "RRB NTPC (Railways Accounts Assistant)",
        positiveMark: 1,
        negativeMark: 0.33,
        durationSec: 300,
        questions: [
          { id: "rrb1", topic: "Arithmetic", q: "A train 180m long passes a pole in 9 seconds. What is its speed in km/h?", opts: ["60 km/h", "72 km/h", "54 km/h", "80 km/h"], ans: 1, exp: "Speed = 180/9 = 20 m/s = 20 × 18/5 = 72 km/h." },
          { id: "rrb2", topic: "Accounting", q: "A Trial Balance checks:", opts: ["Net Profit accurately", "Arithmetical accuracy of ledger postings", "Cash flow adequacy", "GST credit eligibility"], ans: 1, exp: "Trial balance verifies total debits equal total credits in ledger accounts." },
          { id: "rrb3", topic: "General Awareness", q: "Which body recommends sharing of central tax revenues between Union and States in India?", opts: ["Planning Commission", "Finance Commission (Art. 280)", "SEBI", "CAG"], ans: 1, exp: "Article 280 constitutes the Finance Commission every 5 years." },
          { id: "rrb4", topic: "Reasoning", q: "If AUDIT is coded as BVEJU, how is COST coded?", opts: ["DPTU", "DPST", "CRTU", "BNSU"], ans: 0, exp: "Each letter shifts +1: C->D, O->P, S->T, T->U." },
          { id: "rrb5", topic: "Arithmetic", q: "Simple Interest on ₹15,000 at 8% p.a. for 3 years is:", opts: ["₹3,200", "₹3,600", "₹4,000", "₹2,400"], ans: 1, exp: "SI = (15000 × 8 × 3) / 100 = ₹3,600." }
        ]
      },
      "State PSC": {
        name: "State PSC (Commercial Tax Officer)",
        positiveMark: 2,
        negativeMark: 0.66,
        durationSec: 300,
        questions: [
          { id: "psc1", topic: "GST Law", q: "For intra-state supply of goods worth ₹1,00,000 attracting 18% GST, the tax split is:", opts: ["18% IGST", "9% CGST + 9% SGST", "12% SGST + 6% CGST", "Exempt"], ans: 1, exp: "Intra-state supplies split GST equally into CGST (9%) and SGST (9%)." },
          { id: "psc2", topic: "Commercial Tax", q: "E-Way Bill is generally mandatory under GST for inter-state movement of goods when consignment value exceeds:", opts: ["₹10,000", "₹25,000", "₹50,000", "₹2,00,000"], ans: 2, exp: "Rule 138 of CGST Rules mandates E-Way Bill for consignment value > ₹50,000." },
          { id: "psc3", topic: "Polity & Economy", q: "Who chairs the GST Council in India?", opts: ["Prime Minister", "Union Finance Minister", "RBI Governor", "Speaker of Lok Sabha"], ans: 1, exp: "Under Article 279A, the Union Finance Minister is the Chairperson of the GST Council." },
          { id: "psc4", topic: "Financial Scrutiny", q: "If Gross Profit is ₹4,00,000 and Revenue is ₹16,00,000, Gross Profit Ratio is:", opts: ["20%", "25%", "30%", "40%"], ans: 1, exp: "(4,00,000 / 16,00,000) × 100 = 25%." },
          { id: "psc5", topic: "State Taxation", q: "Detention & seizure of goods in transit without valid invoice/e-Way bill is covered under which GST section?", opts: ["Section 129", "Section 44", "Section 16", "Section 80"], ans: 0, exp: "Section 129 of CGST/SGST Act governs detention, seizure, and release of goods and conveyances in transit." }
        ]
      }
    },
    cases: [
      {
        id: "cag-case",
        title: "Case 1: CAG Propriety & GFR Procurement Audit",
        scenario: "A state municipal department split a ₹22,00,000 IT equipment purchase into 5 separate bills of ₹4,40,000 each on the same day to the same supplier to avoid open e-tender threshold (₹5,00,000 under GFR Rule 149/161), and paid 100% advance without a performance bank guarantee.",
        questions: [
          {
            q: "Which primary audit irregularity should the AAO / CAG Auditor report?",
            opts: [
              "Split-purchasing to bypass open tender competition & unauthorized 100% advance without security.",
              "GST rate should be 5% instead of 18%.",
              "Equipment should be depreciated over 50 years."
            ],
            ans: 0,
            exp: "Splitting purchases to circumvent financial sanction/tendering thresholds violates General Financial Rules (GFR) canons of financial propriety."
          },
          {
            q: "What financial safeguard was bypassed by releasing 100% advance payment?",
            opts: [
              "Retention money / Performance Bank Guarantee & Delivery Inspection Certificate.",
              "Dividend Distribution Tax.",
              "Repo Rate adjustment."
            ],
            ans: 0,
            exp: "Government payments require goods receipt/inspection certification and Performance Security before full release."
          }
        ]
      },
      {
        id: "cto-case",
        title: "Case 2: Commercial Tax Officer — Transit & ITC Enforcement",
        scenario: "During highway inspection, a truck carrying taxable electronics worth ₹6,00,000 (18% GST) from Surat to Pune is stopped. Driver produces a tax invoice dated 3 days ago, but NO e-Way Bill was generated. Additionally, the seller's GSTR-3B shows zero tax paid on prior quarters.",
        questions: [
          {
            q: "Under Section 129 of the CGST/SGST Act, what penalty applies to the owner coming forward for release of taxable goods?",
            opts: [
              "Flat ₹500 late fee",
              "Penalty equal to 200% of the tax payable (₹2,16,000 on ₹1,08,000 tax)",
              "No penalty since invoice exists"
            ],
            ans: 1,
            exp: "Post Finance Act 2021 amendment to Sec 129(1)(a), penalty for taxable goods when owner comes forward is 200% of tax payable."
          },
          {
            q: "Can the Pune buyer claim Input Tax Credit (ITC) if the supplier has NOT actually deposited tax to the government (Sec 16(2)(c))?",
            opts: [
              "Yes, invoice alone guarantees unconditional ITC.",
              "No — Section 16(2)(c) & GSTR-2B matching require actual tax payment to government.",
              "Only 50% ITC is allowed."
            ],
            ans: 1,
            exp: "Under Section 16(2)(aa) & (c), valid ITC requires supplier reflection in GSTR-2B and actual tax remittance."
          }
        ]
      }
    ]
  };

  // -------------------- LAB 5 DATA --------------------
  const TECH_DATA = {
    biSales: [
      { quarter: "Q1", region: "West", category: "Electronics", units: 420, revenue: 1260000, cost: 882000 },
      { quarter: "Q1", region: "South", category: "Apparel", units: 680, revenue: 612000, cost: 367200 },
      { quarter: "Q1", region: "North", category: "Home", units: 310, revenue: 465000, cost: 325500 },
      { quarter: "Q2", region: "West", category: "Electronics", units: 510, revenue: 1530000, cost: 1040400 },
      { quarter: "Q2", region: "South", category: "Apparel", units: 740, revenue: 666000, cost: 399600 },
      { quarter: "Q2", region: "East", category: "Home", units: 260, revenue: 390000, cost: 288600 },
      { quarter: "Q3", region: "West", category: "Electronics", units: 600, revenue: 1800000, cost: 1224000 },
      { quarter: "Q3", region: "North", category: "Apparel", units: 590, revenue: 531000, cost: 318600 },
      { quarter: "Q3", region: "East", category: "Electronics", units: 210, revenue: 630000, cost: 472500 },
      { quarter: "Q4", region: "South", category: "Electronics", units: 540, revenue: 1620000, cost: 1101600 },
      { quarter: "Q4", region: "West", category: "Home", units: 490, revenue: 735000, cost: 477750 },
      { quarter: "Q4", region: "North", category: "Electronics", units: 430, revenue: 1290000, cost: 890100 }
    ],
    sapScenarios: [
      {
        id: "sap1",
        stepTitle: "Step 1: Post General Ledger Rent Expense (G/L Entry)",
        desc: "You need to post an indirect expense voucher (Office Rent ₹30,000) directly in SAP FI General Ledger.",
        tcode: "FB50",
        docType: "SA",
        debitKey: "40",
        creditKey: "50",
        tcodeOpts: ["FB50 (G/L Account Document)", "FB60 (Vendor Invoice)", "FB70 (Customer Invoice)", "F-53 (Vendor Payment)"],
        docOpts: ["SA (G/L Account Doc)", "KR (Vendor Invoice)", "KZ (Vendor Payment)", "DR (Customer Invoice)"],
        explanation: "FB50 posts G/L-to-G/L entries using Document Type SA and Posting Keys 40 (Debit G/L) / 50 (Credit G/L)."
      },
      {
        id: "sap2",
        stepTitle: "Step 2: Book Vendor Invoice in Accounts Payable (P2P)",
        desc: "Vendor 'Tata Steel Supplies' submits a non-PO invoice for ₹1,20,000. Enter it in SAP FI-AP.",
        tcode: "FB60",
        docType: "KR",
        debitKey: "40",
        creditKey: "31",
        tcodeOpts: ["FB50 (G/L Account Document)", "FB60 (Enter Incoming Vendor Invoice)", "F-28 (Incoming Customer Payment)", "FS10N (GL Balance)"],
        docOpts: ["SA (G/L Doc)", "KR (Vendor Invoice)", "KZ (Vendor Payment)", "DZ (Customer Payment)"],
        explanation: "FB60 records a Vendor Invoice with Document Type KR, debiting Expense (Key 40) and crediting Vendor (Key 31)."
      },
      {
        id: "sap3",
        stepTitle: "Step 3: Outgoing Payment to Clear Vendor Open Item",
        desc: "Clear Tata Steel's open payable of ₹1,20,000 via bank transfer in SAP FI.",
        tcode: "F-53",
        docType: "KZ",
        debitKey: "25",
        creditKey: "50",
        tcodeOpts: ["F-53 (Post Outgoing Payment)", "FB70 (Customer Invoice)", "F-28 (Incoming Payment)", "FBL1N (Vendor Line Items)"],
        docOpts: ["SA (G/L Doc)", "KR (Vendor Invoice)", "KZ (Vendor Payment)", "DR (Customer Invoice)"],
        explanation: "F-53 executes Outgoing Vendor Payment (Doc Type KZ): Debit Vendor (Key 25) and Credit Bank G/L (Key 50)."
      },
      {
        id: "sap4",
        stepTitle: "Step 4: Book Customer Sales Invoice (O2C)",
        desc: "Issue a ₹2,00,000 B2B sales invoice to customer 'Reliance Retail' in Accounts Receivable.",
        tcode: "FB70",
        docType: "DR",
        debitKey: "01",
        creditKey: "50",
        tcodeOpts: ["FB60 (Vendor Invoice)", "FB70 (Enter Outgoing Customer Invoice)", "F-53 (Outgoing Payment)", "OB52 (Posting Periods)"],
        docOpts: ["DR (Customer Invoice)", "DZ (Customer Payment)", "KR (Vendor Invoice)", "SA (G/L Doc)"],
        explanation: "FB70 creates a Customer Invoice (Doc Type DR): Debit Customer (Key 01) and Credit Revenue G/L (Key 50)."
      }
    ]
  };

  // -------------------- 26 BLUE-CHIP REFERENCE COMPANIES (6 SECTORS) --------------------
  const REFERENCE_COMPANIES = [
    {
      sector: "Banking & Financial Services (Ratio & CAMEL Analysis)",
      focus: "Capital Adequacy (CAR), NIM, GNPA/NNPA, CASA Ratio, ROA & Cost-to-Income",
      companies: ["HDFC Bank Ltd.", "State Bank of India (SBI)", "ICICI Bank Ltd.", "Axis Bank Ltd.", "Bajaj Finance Ltd."],
      sampleCase: {
        company: "HDFC Bank Ltd. (Illustrative Educational Case)",
        note: "Banking & NBFCs are evaluated using CAMEL (Capital, Asset Quality, Management, Earnings, Liquidity) rather than standard manufacturing Current Ratio.",
        rev: 240.0, pat: 60.0, ca: 180.0, inv: 0.0, cl: 120.0, debt: 90.0, eq: 300.0
      }
    },
    {
      sector: "IT & Software Services (Clean Balance Sheets & Low Debt)",
      focus: "Near-zero Debt-to-Equity, High ROE (>25%), Strong Net Profit Margin & Cash Reserves",
      companies: ["Tata Consultancy Services (TCS)", "Infosys Ltd.", "Wipro Ltd.", "HCL Technologies Ltd."],
      sampleCase: {
        company: "Tata Consultancy Services (TCS) — Illustrative Case",
        note: "Asset-light IT leaders carry minimal debt and zero physical inventory, producing high Quick Ratio & ROE.",
        rev: 250.0, pat: 45.0, ca: 110.0, inv: 0.0, cl: 44.0, debt: 10.0, eq: 150.0
      }
    },
    {
      sector: "FMCG (Working Capital & Inventory Ratios)",
      focus: "Fast Inventory Turnover, Cash Conversion Cycle, High Asset Efficiency & Brand Margins",
      companies: ["Hindustan Unilever Ltd. (HUL)", "ITC Ltd.", "Nestlé India Ltd.", "Britannia Industries Ltd.", "Dabur India Ltd."],
      sampleCase: {
        company: "Hindustan Unilever Ltd. (HUL) — Illustrative Case",
        note: "FMCG companies run lean or negative working capital because dealers pay fast while inventory turns rapidly.",
        rev: 200.0, pat: 24.0, ca: 90.0, inv: 30.0, cl: 45.0, debt: 60.0, eq: 120.0
      }
    },
    {
      sector: "Automobile & Manufacturing (Fixed Asset, Leverage & Costing)",
      focus: "CapEx Intensity, Debt-to-Equity, Break-Even Volume, Material/Labour Variance",
      companies: ["Tata Motors Ltd.", "Maruti Suzuki India Ltd.", "Mahindra & Mahindra Ltd.", "Bajaj Auto Ltd.", "Larsen & Toubro (L&T)"],
      sampleCase: {
        company: "Maruti Suzuki India Ltd. — Illustrative Case",
        note: "Auto & Engineering firms require heavy plant & machinery CapEx and careful inventory/break-even management.",
        rev: 320.0, pat: 32.0, ca: 140.0, inv: 50.0, cl: 70.0, debt: 48.0, eq: 160.0
      }
    },
    {
      sector: "Pharma & Healthcare",
      focus: "R&D Spend %, Gross Margin, Receivable Days (US/Domestic) & Regulatory Compliance",
      companies: ["Sun Pharmaceutical Industries Ltd.", "Dr. Reddy's Laboratories Ltd.", "Cipla Ltd."],
      sampleCase: {
        company: "Sun Pharmaceutical Industries Ltd. — Illustrative Case",
        note: "Pharma leaders balance strong gross margins with multi-month receivable & specialty inventory cycles.",
        rev: 180.0, pat: 27.0, ca: 105.0, inv: 35.0, cl: 42.0, debt: 30.0, eq: 150.0
      }
    },
    {
      sector: "Conglomerates, Energy & Telecom",
      focus: "Massive CapEx, EBITDA Margins, Debt-Service Coverage & Long-Term Leverage",
      companies: ["Reliance Industries Ltd. (RIL)", "Tata Steel Ltd.", "NTPC Ltd.", "Bharti Airtel Ltd."],
      sampleCase: {
        company: "Reliance Industries Ltd. (RIL) — Illustrative Case",
        note: "Energy, Power & Telecom giants deploy large long-term debt to fund refineries, power plants, and 5G networks.",
        rev: 500.0, pat: 45.0, ca: 210.0, inv: 60.0, cl: 140.0, debt: 180.0, eq: 300.0
      }
    }
  ];

  window.BComApp.LAB_MODULES = LAB_MODULES;
  window.BComApp.REFERENCE_COMPANIES = REFERENCE_COMPANIES;
  window.BComApp.ACCOUNTING_DATA = ACCOUNTING_DATA;
  window.BComApp.BANKING_DATA = BANKING_DATA;
  window.BComApp.CORPORATE_DATA = CORPORATE_DATA;
  window.BComApp.GOVERNMENT_DATA = GOVERNMENT_DATA;
  window.BComApp.TECH_DATA = TECH_DATA;
})();
