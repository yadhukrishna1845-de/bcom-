/**
 * Subject-Wise Practical Labs mapped strictly to University of Calicut B.Com Honours
 * courses, modules, and difficulty tiers (Easy / Medium / Advanced).
 */

export const SUBJECT_LABS = [
  {
    id: "lab-financial-accounting",
    category: "Accounting",
    title: "Journal, Trial Balance & Final Accounts Lab",
    courseCode: "COM2CJ101",
    courseTitle: "Financial Accounting",
    semester: 2,
    moduleNo: "I–II",
    topic: "Double-Entry Accounting, Trial Balance & Trading/P&L/Balance Sheet",
    objective: "Verify Debit = Credit equality, classify ledger items, and compute Gross Profit, Net Profit, and Total Assets.",
    requiredConcepts: ["Golden Rules of Accounting", "Double-Entry Principle", "Accrual & Adjustments", "Accounting Equation"],
    workspaceType: "financial_accounting",
    scenarios: {
      easy: {
        prompt: "A trader starts with Cash ₹2,00,000 (Capital). Buys goods for cash ₹80,000. Sells goods for cash ₹1,10,000. Pays Rent ₹10,000. Closing Stock is ₹15,000.",
        expected: { sales: 110000, grossProfit: 45000, netProfit: 35000, closingCash: 220000 },
        hint: "Gross Profit = Sales + Closing Stock − Purchases. Net Profit = Gross Profit − Rent."
      },
      medium: {
        prompt: "Opening Stock ₹25,000, Purchases ₹1,50,000, Direct Wages ₹20,000, Sales ₹2,40,000, Closing Stock ₹35,000, Salaries ₹28,000, Outstanding Salaries ₹4,000.",
        expected: { sales: 240000, grossProfit: 80000, netProfit: 48000, totalDirectCost: 160000 },
        hint: "COGS = Op.Stock + Purchases + Direct Wages − Cl.Stock = 25k + 150k + 20k − 35k. Deduct both paid and outstanding salaries!"
      },
      advanced: {
        prompt: "Sales ₹5,00,000, COGS ₹3,20,000, Operating Expenses ₹65,000, Depreciation @10% on Machinery ₹1,50,000, Bad Debts ₹5,000, Interest Received ₹8,000.",
        expected: { sales: 500000, grossProfit: 180000, netProfit: 103000, depreciation: 15000 },
        hint: "Gross Profit = 5,00,000 − 3,20,000. Net Profit = GP − OpEx − Dep(15k) − Bad Debts(5k) + Interest(8k)."
      }
    }
  },
  {
    id: "lab-corporate-accounting",
    category: "Corporate Accounting",
    title: "Share Capital & Corporate Reporting Lab",
    courseCode: "COM4CJ204",
    courseTitle: "Corporate Accounting",
    semester: 4,
    moduleNo: "I–II",
    topic: "Issue of Shares, Securities Premium & Forfeiture",
    objective: "Compute Share Application money, Allotment with premium, Calls-in-Arrears, and Capital Reserve on reissue.",
    requiredConcepts: ["Schedule III Balance Sheet", "Face Value vs Securities Premium", "Share Forfeiture Account"],
    workspaceType: "numeric_fields",
    scenarios: {
      easy: {
        prompt: "ABC Ltd issues 10,000 Equity Shares of ₹10 each at ₹12 (₹2 premium). Payable: Application ₹3, Allotment ₹5 (incl. ₹2 premium), Call ₹4. All shares subscribed and paid.",
        fields: [
          { key: "shareCapital", label: "Equity Share Capital (₹)", expected: 100000 },
          { key: "securitiesPremium", label: "Securities Premium (₹)", expected: 20000 },
          { key: "totalProceeds", label: "Total Cash Received (₹)", expected: 120000 }
        ],
        hint: "Share Capital uses Face Value (10,000 × ₹10). Securities Premium = 10,000 × ₹2."
      },
      medium: {
        prompt: "A shareholder holding 500 shares of ₹10 each paid Application ₹3 and Allotment ₹3, but failed to pay Final Call ₹4. Shares are forfeited.",
        fields: [
          { key: "calledUp", label: "Total Called-Up Amount (₹)", expected: 5000 },
          { key: "forfeitedAmount", label: "Share Forfeiture Credit (₹)", expected: 3000 },
          { key: "callsInArrears", label: "Calls-in-Arrears Credited (₹)", expected: 2000 }
        ],
        hint: "Forfeiture Credit = amount actually received (500 × ₹6)."
      },
      advanced: {
        prompt: "From the 500 forfeited shares (forfeiture balance ₹3,000), 300 shares are reissued as fully paid at ₹8 per share (discount ₹2/share).",
        fields: [
          { key: "reissueProceeds", label: "Bank Dr on Reissue (₹)", expected: 2400 },
          { key: "discountUsed", label: "Share Forfeiture Dr (Discount ₹)", expected: 600 },
          { key: "capitalReserve", label: "Transfer to Capital Reserve (₹)", expected: 1200 }
        ],
        hint: "Proportionate forfeiture on 300 shares = (3000/500)×300 = ₹1,800. Capital Reserve = ₹1,800 − ₹600."
      }
    }
  },
  {
    id: "lab-cost-sheet",
    category: "Cost & Management",
    title: "Cost Sheet & Break-Even Analysis Lab",
    courseCode: "COM5CJ303",
    courseTitle: "Cost Accounting",
    semester: 5,
    moduleNo: "I–IV",
    topic: "Prime Cost, Works Cost, Cost of Production & BEP",
    objective: "Prepare a structured Cost Sheet and determine Break-Even Units and Margin of Safety.",
    requiredConcepts: ["Prime Cost = DM + DL + DE", "Factory Overhead", "Contribution Margin", "BEP = Fixed Cost / Contribution per unit"],
    workspaceType: "numeric_fields",
    scenarios: {
      easy: {
        prompt: "Direct Material ₹80,000, Direct Labour ₹50,000, Direct Expenses ₹10,000, Factory Overheads ₹40,000, Admin Overheads ₹20,000.",
        fields: [
          { key: "primeCost", label: "Prime Cost (₹)", expected: 140000 },
          { key: "worksCost", label: "Works / Factory Cost (₹)", expected: 180000 },
          { key: "costOfProduction", label: "Cost of Production (₹)", expected: 200000 }
        ],
        hint: "Prime Cost = 80k + 50k + 10k. Works Cost = Prime Cost + 40k. Cost of Production = Works Cost + 20k."
      },
      medium: {
        prompt: "Selling Price ₹50/unit, Variable Cost ₹30/unit, Fixed Costs ₹1,20,000, Actual Sales 8,000 units.",
        fields: [
          { key: "contributionPerUnit", label: "Contribution per Unit (₹)", expected: 20 },
          { key: "bepUnits", label: "Break-Even Point (Units)", expected: 6000 },
          { key: "mosUnits", label: "Margin of Safety (Units)", expected: 2000 }
        ],
        hint: "Contribution = SP − VC = ₹20. BEP = 1,20,000 / 20 = 6,000 units. MoS = Actual − BEP."
      },
      advanced: {
        prompt: "P/V Ratio is 40%, Fixed Cost is ₹2,00,000, Desired Profit is ₹1,20,000.",
        fields: [
          { key: "bepSales", label: "BEP Sales (₹)", expected: 500000 },
          { key: "requiredSales", label: "Sales for Desired Profit (₹)", expected: 800000 }
        ],
        hint: "BEP Sales = Fixed Cost / P/V Ratio. Required Sales = (FC + Profit) / P/V Ratio."
      }
    }
  },
  {
    id: "lab-ratio-analysis",
    category: "Financial Management",
    title: "Financial Ratios & Capital Budgeting Lab",
    courseCode: "COM4CJ205",
    courseTitle: "Financial Management",
    semester: 4,
    moduleNo: "II–IV",
    topic: "Liquidity, Solvency Ratios & Time Value of Money",
    objective: "Compute key financial ratios and evaluate simple investment compounding accurately.",
    requiredConcepts: ["Current Ratio", "Quick Ratio", "Debt-Equity Ratio", "Compound FV = PV × (1+r)^n"],
    workspaceType: "numeric_fields",
    scenarios: {
      easy: {
        prompt: "Current Assets ₹4,00,000, Inventory ₹1,00,000, Current Liabilities ₹2,00,000, Long-term Debt ₹3,00,000, Equity ₹5,00,000.",
        fields: [
          { key: "currentRatio", label: "Current Ratio (x)", expected: 2, tol: 0.05 },
          { key: "quickRatio", label: "Quick Ratio (x)", expected: 1.5, tol: 0.05 },
          { key: "debtEquity", label: "Debt-to-Equity Ratio (x)", expected: 0.6, tol: 0.05 }
        ],
        hint: "Quick Assets = Current Assets − Inventory. Divide by Current Liabilities."
      },
      medium: {
        prompt: "Invest ₹1,00,000 today at 10% p.a. compounded annually for 2 years.",
        fields: [
          { key: "fv", label: "Future Value after 2 Years (₹)", expected: 121000, tol: 50 },
          { key: "compoundInterest", label: "Compound Interest Earned (₹)", expected: 21000, tol: 50 }
        ],
        hint: "FV = 1,00,000 × (1.10)² = ₹1,21,000."
      },
      advanced: {
        prompt: "Project requires initial outlay ₹1,00,000. Year 1 cash inflow ₹66,000, Year 2 cash inflow ₹60,500. Discount rate = 10%.",
        fields: [
          { key: "pvInflows", label: "Total PV of Inflows (₹)", expected: 110000, tol: 100 },
          { key: "npv", label: "Net Present Value (₹)", expected: 10000, tol: 100 }
        ],
        hint: "PV1 = 66,000/1.1 = 60,000. PV2 = 60,500/1.21 = 50,000. NPV = Total PV − Outlay."
      }
    }
  },
  {
    id: "lab-income-tax",
    category: "Taxation",
    title: "Income Tax (FY 2024-25 Sec 115BAC) & GST Lab",
    courseCode: "COM5CJ301",
    courseTitle: "Income Tax Law & Accounts / GST",
    semester: 5,
    moduleNo: "I–IV",
    topic: "Taxable Income (Educational Ref: FY 2024-25 New Regime) & GST Split",
    objective: "Apply ₹75,000 standard deduction, Section 87A rebate, and intra-state CGST/SGST vs inter-state IGST.",
    requiredConcepts: ["FY 2024-25 New Regime (Sec 115BAC)", "Standard Deduction ₹75,000", "CGST/SGST vs IGST", "Educational Reference Only"],
    workspaceType: "numeric_fields",
    taxYearNote: "Applicable Reference Framework: Income Tax FY 2024-25 (AY 2025-26) New Regime u/s 115BAC & Indian GST Law — educational simulation only, not tax advice.",
    scenarios: {
      easy: {
        prompt: "Intra-state sale in Kerala of taxable value ₹50,000 at 18% GST rate.",
        fields: [
          { key: "cgst", label: "CGST @9% (₹)", expected: 4500 },
          { key: "sgst", label: "SGST @9% (₹)", expected: 4500 },
          { key: "invoiceTotal", label: "Total Invoice Value (₹)", expected: 59000 }
        ],
        hint: "Intra-state GST splits 18% equally into 9% CGST + 9% SGST."
      },
      medium: {
        prompt: "Salaried employee Gross Salary ₹7,50,000 under FY 2024-25 New Regime (Sec 115BAC). Deduct ₹75,000 standard deduction.",
        fields: [
          { key: "taxableIncome", label: "Net Taxable Income (₹)", expected: 675000 },
          { key: "netTax", label: "Final Tax Payable after Sec 87A (₹)", expected: 0 }
        ],
        hint: "Since taxable income (₹6,75,000) is ≤ ₹7,00,000 under FY 2024-25 Sec 115BAC, Section 87A rebate makes tax ₹0!"
      },
      advanced: {
        prompt: "Inter-state supply taxable value ₹1,00,000 @18% IGST. Eligible Input Tax Credit (ITC) available: ₹11,500.",
        fields: [
          { key: "outputIgst", label: "Output IGST (₹)", expected: 18000 },
          { key: "cashPayable", label: "Net GST Cash Payable (₹)", expected: 6500 }
        ],
        hint: "Net Cash Payable = Output IGST (18,000) − Eligible ITC (11,500)."
      }
    }
  },
  {
    id: "lab-banking",
    category: "Banking & Finance",
    title: "Banking Credit, Interest & FOIR Lab",
    courseCode: "COM5EJ303(2)",
    courseTitle: "Banking Operations / Financial Services",
    semester: 5,
    moduleNo: "I–III",
    topic: "Simple vs Compound Interest, FOIR & LTV Appraisal",
    objective: "Evaluate borrower repayment capacity using FOIR and Loan-to-Value ratios.",
    requiredConcepts: ["FOIR = (Existing EMIs + New EMI) / Net Income", "LTV = Loan / Property Value", "Simple Interest = PRT/100"],
    workspaceType: "numeric_fields",
    scenarios: {
      easy: {
        prompt: "Deposit ₹50,000 at 8% p.a. Simple Interest for 3 years.",
        fields: [
          { key: "interest", label: "Simple Interest (₹)", expected: 12000 },
          { key: "maturity", label: "Maturity Value (₹)", expected: 62000 }
        ],
        hint: "SI = (50,000 × 8 × 3) / 100 = ₹12,000."
      },
      medium: {
        prompt: "Applicant Net Monthly Income ₹80,000, Existing EMI ₹10,000, Proposed EMI ₹22,000. Property value ₹40,00,000, Loan requested ₹30,00,000.",
        fields: [
          { key: "foirPct", label: "FOIR (%)", expected: 40, tol: 0.5 },
          { key: "ltvPct", label: "LTV (%)", expected: 75, tol: 0.5 }
        ],
        hint: "FOIR = (10k + 22k)/80k × 100 = 40%. LTV = 30L/40L × 100 = 75%."
      },
      advanced: {
        prompt: "Bank deposits ₹1,000 Cr, Loans & Advances ₹780 Cr, Gross NPA ₹15.6 Cr.",
        fields: [
          { key: "cdRatio", label: "Credit-Deposit Ratio (%)", expected: 78, tol: 0.2 },
          { key: "gnpaPct", label: "Gross NPA Ratio (%)", expected: 2, tol: 0.1 }
        ],
        hint: "CD Ratio = Advances / Deposits. GNPA % = GNPA / Gross Advances."
      }
    }
  },
  {
    id: "lab-statistics-analytics",
    category: "Statistics & Analytics",
    title: "Statistics & Business Analytics Lab",
    courseCode: "COM4CJ203",
    courseTitle: "Quantitative Techniques / Business Analytics",
    semester: 4,
    moduleNo: "I–III",
    topic: "Mean, Median, Range, Variance & Chart Interpretation",
    objective: "Input or analyze real sales data, visualize distributions dynamically, and compute central tendency accurately.",
    requiredConcepts: ["Arithmetic Mean", "Median", "Range = Max − Min", "Visual Distribution Analysis"],
    workspaceType: "statistics",
    scenarios: {
      easy: {
        prompt: "Monthly sales (₹ in Lakhs): 10, 15, 20, 25, 30.",
        dataset: [10, 15, 20, 25, 30],
        hint: "Mean = Sum / Count. Median = middle sorted value."
      },
      medium: {
        prompt: "Branch quarterly revenue (₹ Lakhs): 12, 18, 18, 24, 28, 32.",
        dataset: [12, 18, 18, 24, 28, 32],
        hint: "For even count (6), Median is average of 3rd and 4th sorted values."
      },
      advanced: {
        prompt: "Weekly demand units: 40, 42, 48, 50, 60, 66.",
        dataset: [40, 42, 48, 50, 60, 66],
        hint: "Compute Mean, Median, and Range (Max − Min) and interpret dispersion."
      }
    }
  },
  {
    id: "lab-business-case",
    category: "Business & Management",
    title: "Business Decision & Management Case Lab",
    courseCode: "COM1CJ101",
    courseTitle: "Management Principles and Applications",
    semester: 1,
    moduleNo: "I–IV",
    topic: "Management Principles, Ethics & Strategic Decision Making",
    objective: "Apply Fayol's principles, MBO, and organizational design to realistic business cases.",
    requiredConcepts: ["Unity of Command", "Span of Control", "Delegation vs Decentralization", "Business Ethics"],
    workspaceType: "case_decision",
    scenarios: {
      easy: {
        prompt: "A growing Kochi retail chain has sales staff receiving conflicting daily targets from BOTH the Branch Manager and the Regional Marketing Head, causing low morale.",
        question: "Which Fayol principle is directly violated?",
        options: [
          "Unity of Command",
          "Esprit de Corps",
          "Order",
          "Remuneration"
        ],
        correctIdx: 0,
        explanation: "Unity of Command states each employee should receive orders from only one superior to avoid confusion and conflict."
      },
      medium: {
        prompt: "A D2C startup wants faster regional decision-making in Kerala, Tamil Nadu, and Karnataka without losing central financial control.",
        question: "Which structural approach best balances autonomy and oversight?",
        options: [
          "Complete centralization of all daily decisions",
          "Decentralized operational authority with centralized financial controls",
          "Eliminating all regional managers",
          "Removing reporting lines completely"
        ],
        correctIdx: 1,
        explanation: "Strategic decentralization empowers local teams while keeping financial governance and policies aligned centrally."
      },
      advanced: {
        prompt: "Under MBO (Management by Objectives), a sales team is told 'increase revenue somehow' with no measurable target, timeline, or review checkpoint.",
        question: "What core MBO element is missing?",
        options: [
          "Strict autocratic supervision",
          "SMART jointly-set goals and periodic performance review",
          "Informal grapevine communication",
          "Unilateral penalty rules"
        ],
        correctIdx: 1,
        explanation: "MBO requires Specific, Measurable, Achievable, Relevant, Time-bound objectives agreed jointly with structured reviews."
      }
    }
  }
];
