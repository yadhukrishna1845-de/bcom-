/**
 * Maps official University of Calicut B.Com Honours course categories/keywords
 * to COMMERCIA practical labs, career departments, roles, and certifications.
 * Kept strictly separate from official syllabus content.
 */

export function getCourseConnections(course) {
  const code = String(course?.officialCourseCode || course?.courseCode || "").toUpperCase();
  const title = String(course?.officialCourseTitle || course?.title || "").toLowerCase();

  if (/financial accounting|corporate accounting|account|ifrs|ind as|reporting|audit/.test(title) || /COM2CJ101|COM3CJ202|COM4CJ204|COM5CJ302|COM6CJ304/.test(code)) {
    return {
      labId: "lab-financial-accounting",
      deptId: "accounting",
      deptName: "Accounting & Audit",
      skills: ["Double-Entry Bookkeeping", "Ind AS Financial Reporting", "Trial Balance & Final Accounts", "Audit Verification"],
      roles: [
        { title: "Financial Accountant", path: "/departments/accounting" },
        { title: "Statutory Auditor", path: "/departments/accounting" }
      ],
      certifications: ["CA (ICAI)", "ACCA", "CMA India"],
      workplaceExample: "Closing monthly ledgers, preparing Schedule III P&L and Balance Sheet, and reconciling vendor balances."
    };
  }
  if (/cost|management accounting|budget|marginal|standard/.test(title) || /COM5CJ303|COM6CJ305|MN104|MN204|MN304/.test(code)) {
    return {
      labId: "lab-cost-sheet",
      deptId: "accounting",
      deptName: "Cost & Management Accounting",
      skills: ["Cost Sheet Preparation", "Break-Even & CVP Analysis", "Variance Analysis", "Budgeting"],
      roles: [
        { title: "Cost Analyst", path: "/departments/accounting" },
        { title: "Management Accountant", path: "/departments/corporate-finance" }
      ],
      certifications: ["CMA India", "CIMA", "FP&A Certificate"],
      workplaceExample: "Determining unit manufacturing cost, setting selling price margins, and tracking budget vs actual variances."
    };
  }
  if (/tax|gst|income tax|direct tax|indirect tax|e-filing/.test(title) || /COM5CJ301|COM6CJ306|FS113\(2\)/.test(code)) {
    return {
      labId: "lab-income-tax",
      deptId: "taxation",
      deptName: "Taxation & Compliance",
      skills: ["Income Tax Computation", "GST Return Filing", "Tax Deductions & Exemptions", "Compliance"],
      roles: [
        { title: "Tax Consultant", path: "/departments/taxation" },
        { title: "GST Practitioner", path: "/departments/taxation" }
      ],
      certifications: ["CA (ICAI)", "GST Certification (ICAI)", "Enrolled Agent"],
      workplaceExample: "Computing taxable income under applicable FY slabs, reconciling GSTR-2B ITC, and filing returns accurately."
    };
  }
  if (/bank|insurance|financial market|investment|wealth|portfolio|finance|capital|working capital|micro finance/.test(title)) {
    return {
      labId: "lab-ratio-analysis",
      deptId: "banking",
      deptName: "Banking & Financial Services",
      skills: ["Financial Ratio Analysis", "Capital Budgeting (NPV/IRR)", "Time Value of Money", "Credit Appraisal"],
      roles: [
        { title: "Credit Analyst", path: "/departments/banking" },
        { title: "Financial Analyst", path: "/departments/corporate-finance" }
      ],
      certifications: ["CFA", "NISM Series", "JAIIB / CAIIB"],
      workplaceExample: "Evaluating company liquidity & solvency ratios, calculating loan EMI/FOIR, and comparing investment NPVs."
    };
  }
  if (/stat|analytic|data|excel|python|business intelligence|quant|research|methodology/.test(title)) {
    return {
      labId: "lab-statistics-analytics",
      deptId: "tech-analytics",
      deptName: "Business Analytics & Finance Tech",
      skills: ["Descriptive Statistics", "Correlation & Regression", "Data Visualization", "Spreadsheet Modelling"],
      roles: [
        { title: "Business Analyst", path: "/departments/tech-analytics" },
        { title: "Financial Data Analyst", path: "/departments/tech-analytics" }
      ],
      certifications: ["Google Data Analytics", "Microsoft Excel Expert", "Power BI PL-300"],
      workplaceExample: "Summarizing sales datasets, measuring dispersion, running regression trends, and presenting executive dashboards."
    };
  }
  return {
    labId: "lab-business-case",
    deptId: "management",
    deptName: "Business, Management & Strategy",
    skills: ["Strategic Decision Making", "Business Case Analysis", "Stakeholder Communication", "Governance"],
    roles: [
      { title: "Management Trainee", path: "/departments/management" },
      { title: "Business Operations Executive", path: "/departments/management" }
    ],
    certifications: ["SHRM / HRCI", "Google Digital Marketing", "Six Sigma Yellow Belt"],
    workplaceExample: "Applying management frameworks to operational bottlenecks, team design, ethics, and market strategy."
  };
}
