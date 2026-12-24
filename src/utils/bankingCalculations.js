/**
 * Pure Banking & NBFC Financial Ratios Calculator.
 * Separates calculated ratios from reported regulatory disclosures.
 */

const safeDiv = (num, den, scale = 1) => {
  if (num === null || num === undefined || den === null || den === undefined) return null;
  const n = Number(num);
  const d = Number(den);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
  return Math.round((n / d) * scale * 100) / 100;
};

export function computeBankingRatios(bankYear, companyType = "Bank") {
  if (!bankYear?.incomeStatement || !bankYear?.balanceSheet) return [];
  const inc = bankYear.incomeStatement;
  const bs = bankYear.balanceSheet;
  const ind = bankYear.bankingIndicators || {};
  const isNbfc = String(companyType || "").toLowerCase().includes("nbfc");

  const niiCalc =
    inc.interestEarned !== undefined && inc.interestExpended !== undefined
      ? inc.interestEarned - inc.interestExpended
      : ind.nii ?? null;

  const equity = (bs.capital ?? 0) + (bs.reservesAndSurplus ?? 0);
  const netCoreIncome = niiCalc !== null && inc.otherIncome !== undefined ? niiCalc + inc.otherIncome : null;

  return [
    {
      id: "nii",
      category: "Core Spread",
      name: "Net Interest Income (NII)",
      formula: "Interest Earned − Interest Expended",
      value: niiCalc,
      unit: "₹ Cr",
      sourceKind: "Calculated",
      explanation: "Core lending spread earned before operating expenses and credit provisions.",
      interpretation: "Primary top-line banking profitability driver."
    },
    {
      id: "nim",
      category: "Core Spread",
      name: "Net Interest Margin (NIM %)",
      formula: "NII / Average Earning Assets × 100",
      value: ind.nimPct ?? null,
      unit: "%",
      sourceKind: "Reported / Indicator",
      explanation: "Spread efficiency across advances and investments.",
      interpretation: (ind.nimPct ?? 0) >= 3.5 ? "Strong core lending spread" : "Competitive prime lending mix"
    },
    {
      id: "costToIncome",
      category: "Efficiency",
      name: "Cost-to-Income Ratio (%)",
      formula: "Operating Expenses / (NII + Other Income) × 100",
      value: safeDiv(inc.operatingExpenses, netCoreIncome, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Share of net core income consumed by staff and branch operating expenses.",
      interpretation: (safeDiv(inc.operatingExpenses, netCoreIncome, 100) ?? 100) <= 45 ? "Highly efficient branch/digital cost base" : "Branch-heavy operating structure"
    },
    {
      id: "cdRatio",
      category: "Liquidity & Funding",
      name: isNbfc ? "Advances-to-Borrowings" : "Credit-to-Deposit Ratio (%)",
      formula: isNbfc ? "Advances / Borrowings × 100" : "Advances / Deposits × 100",
      value: isNbfc ? safeDiv(bs.advances, bs.borrowings, 100) : safeDiv(bs.advances, bs.deposits, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: isNbfc
        ? "Shows how wholesale/debt borrowings fund NBFC lending assets (NBFCs do not mobilise retail CASA like universal banks)."
        : "Percentage of customer deposits deployed as borrower advances.",
      interpretation: "Balanced CD ratio supports liquidity without sacrificing NIM."
    },
    {
      id: "casa",
      category: "Liquidity & Funding",
      name: isNbfc ? "Retail Funding Share" : "CASA Ratio (%)",
      formula: isNbfc ? "Not applicable to non-deposit-taking NBFCs" : "(Current + Savings Deposits) / Total Deposits × 100",
      value: isNbfc ? null : ind.casaPct ?? null,
      unit: "%",
      sourceKind: "Reported / Indicator",
      explanation: isNbfc ? "CASA applies strictly to scheduled commercial banks accepting demand deposits." : "Low-cost sticky deposit share.",
      interpretation: (ind.casaPct ?? 0) >= 40 ? "Healthy low-cost deposit franchise" : "Relies more on term deposits"
    },
    {
      id: "gnpa",
      category: "Asset Quality",
      name: "Gross NPA (%)",
      formula: "Gross Non-Performing Advances / Gross Advances × 100",
      value: ind.grossNpaPct ?? null,
      unit: "%",
      sourceKind: "Reported / Indicator",
      explanation: "Share of loan book with overdue principal/interest >90 days before provisions.",
      interpretation: (ind.grossNpaPct ?? 10) <= 2.5 ? "Contained gross credit stress" : "Elevated historical NPA portfolio"
    },
    {
      id: "nnpa",
      category: "Asset Quality",
      name: "Net NPA (%)",
      formula: "(Gross NPA − Provisions) / Net Advances × 100",
      value: ind.netNpaPct ?? null,
      unit: "%",
      sourceKind: "Reported / Indicator",
      explanation: "Residual unprovided credit risk on the balance sheet.",
      interpretation: (ind.netNpaPct ?? 5) <= 0.7 ? "Well-provisioned loan book" : "Monitor provision coverage closely"
    },
    {
      id: "car",
      category: "Capital Adequacy",
      name: "Capital Adequacy (CRAR %)",
      formula: "(Tier 1 + Tier 2 Capital) / Risk-Weighted Assets × 100",
      value: ind.carPct ?? null,
      unit: "%",
      sourceKind: "Reported / Indicator",
      explanation: "Regulatory capital buffer absorbing unexpected credit losses.",
      interpretation: (ind.carPct ?? 0) >= 15 ? "Strong solvency headroom above regulatory floor" : "Adequate regulatory cushion"
    },
    {
      id: "roa",
      category: "Profitability",
      name: "Return on Assets (ROA %)",
      formula: "(Net Profit / Total Assets) × 100",
      value: safeDiv(inc.netProfit, bs.totalAssets, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Core banking asset profitability benchmark (1%+ is strong in Indian banking).",
      interpretation: (safeDiv(inc.netProfit, bs.totalAssets, 100) ?? 0) >= 1.2 ? "Strong banking ROA" : "Moderate asset return"
    },
    {
      id: "roe",
      category: "Profitability",
      name: "Return on Equity (ROE %)",
      formula: "(Net Profit / Total Equity) × 100",
      value: safeDiv(inc.netProfit, equity, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Return earned on Share Capital + Reserves & Surplus.",
      interpretation: (safeDiv(inc.netProfit, equity, 100) ?? 0) >= 14 ? "Strong shareholder return" : "Steady equity compounding"
    }
  ];
}
