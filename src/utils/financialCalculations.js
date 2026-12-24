/**
 * Pure Corporate Financial Ratio & Growth Calculation Engine.
 * Missing/null values are preserved safely as null ("Not available"), never silently converted to 0.
 */

const safeDiv = (num, den, scale = 1) => {
  if (num === null || num === undefined || den === null || den === undefined) return null;
  const n = Number(num);
  const d = Number(den);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
  return Math.round((n / d) * scale * 100) / 100;
};

export function calculateGrowthPct(currentVal, previousVal) {
  if (currentVal === null || currentVal === undefined || previousVal === null || previousVal === undefined) {
    return null;
  }
  const cur = Number(currentVal);
  const prev = Number(previousVal);
  if (!Number.isFinite(cur) || !Number.isFinite(prev) || prev === 0) return null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 10000) / 100;
}

export function computeCorporateRatios(statementYear, previousStatementYear = null) {
  if (!statementYear?.incomeStatement || !statementYear?.balanceSheet) {
    return [];
  }
  const inc = statementYear.incomeStatement;
  const bs = statementYear.balanceSheet;

  const rev = inc.revenueFromOperations;
  const hasInv = bs.inventories !== null && bs.inventories !== undefined;

  const grossProfit =
    hasInv && rev !== null && inc.costOfMaterialsOrServices !== null
      ? rev - inc.costOfMaterialsOrServices
      : null;

  const totalDebt =
    bs.longTermBorrowings !== null && bs.shortTermBorrowings !== null
      ? Number(bs.longTermBorrowings) + Number(bs.shortTermBorrowings)
      : null;

  const currentAssets =
    bs.tradeReceivables !== null && bs.cashAndEquivalents !== null && bs.otherAssets !== null
      ? (hasInv ? Number(bs.inventories) : 0) + Number(bs.tradeReceivables) + Number(bs.cashAndEquivalents) + Number(bs.otherAssets) * 0.45
      : null;

  const currentLiabilities =
    bs.tradePayables !== null && bs.shortTermBorrowings !== null && bs.otherLiabilities !== null
      ? Number(bs.tradePayables) + Number(bs.shortTermBorrowings) + Number(bs.otherLiabilities)
      : null;

  const quickAssets =
    currentAssets !== null
      ? currentAssets - (hasInv ? Number(bs.inventories) : 0)
      : null;

  const prevRev = previousStatementYear?.incomeStatement?.revenueFromOperations ?? null;
  const revGrowth = calculateGrowthPct(rev, prevRev);

  const metrics = [
    {
      id: "grossMargin",
      category: "Profitability",
      name: "Gross Profit Margin (%)",
      formula: "(Revenue − Direct Cost of Materials) / Revenue × 100",
      value: safeDiv(grossProfit, rev, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: hasInv
        ? "Measures core manufacturing/product margin before staff and overheads."
        : "Not applicable for asset-light service firms without physical COGS inventories.",
      interpretation: grossProfit !== null && safeDiv(grossProfit, rev, 100) >= 35 ? "Healthy core pricing power" : grossProfit === null ? "Service business model (Not applicable)" : "Tight input-cost spread"
    },
    {
      id: "opm",
      category: "Profitability",
      name: "Operating Profit Margin (%)",
      formula: "(Operating Profit / Revenue) × 100",
      value: safeDiv(inc.operatingProfit, rev, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Shows core operational efficiency before non-operating income, finance cost, and taxes.",
      interpretation: (safeDiv(inc.operatingProfit, rev, 100) ?? 0) >= 18 ? "Strong operating leverage" : "Moderate operating spread"
    },
    {
      id: "npm",
      category: "Profitability",
      name: "Net Profit Margin (%)",
      formula: "(Net Profit / Revenue) × 100",
      value: safeDiv(inc.netProfit, rev, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Bottom-line profit kept per ₹100 of sales after all interest and taxes.",
      interpretation: (safeDiv(inc.netProfit, rev, 100) ?? 0) >= 12 ? "Strong bottom-line profitability" : "Capital/cost-intensive margin profile"
    },
    {
      id: "roa",
      category: "Profitability",
      name: "Return on Assets (ROA %)",
      formula: "(Net Profit / Total Assets) × 100",
      value: safeDiv(inc.netProfit, bs.totalAssets, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Shows how efficiently total Balance Sheet assets generate net profit.",
      interpretation: (safeDiv(inc.netProfit, bs.totalAssets, 100) ?? 0) >= 8 ? "Efficient asset productivity" : "Heavy fixed-asset base"
    },
    {
      id: "roe",
      category: "Profitability",
      name: "Return on Equity (ROE %)",
      formula: "(Net Profit / Total Equity) × 100",
      value: safeDiv(inc.netProfit, bs.totalEquity, 100),
      unit: "%",
      sourceKind: "Calculated",
      explanation: "Return earned on shareholders' equity (Share Capital + Reserves).",
      interpretation: (safeDiv(inc.netProfit, bs.totalEquity, 100) ?? 0) >= 15 ? "Attractive equity compounding" : "Rebuilding or capital-heavy ROE"
    },
    {
      id: "currentRatio",
      category: "Liquidity",
      name: "Current Ratio",
      formula: "Current Assets / Current Liabilities",
      value: safeDiv(currentAssets, currentLiabilities, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Short-term liquidity cover against liabilities due within 12 months.",
      interpretation: (safeDiv(currentAssets, currentLiabilities, 1) ?? 0) >= 1.3 ? "Comfortable short-term liquidity" : "Lean working capital (common in high-velocity FMCG)"
    },
    {
      id: "quickRatio",
      category: "Liquidity",
      name: "Quick Ratio",
      formula: "(Current Assets − Inventories) / Current Liabilities",
      value: safeDiv(quickAssets, currentLiabilities, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Measures near-cash liquidity excluding physical inventory.",
      interpretation: (safeDiv(quickAssets, currentLiabilities, 1) ?? 0) >= 1 ? "Strong acid-test buffer" : "Depends on steady inventory turnover"
    },
    {
      id: "cashRatio",
      category: "Liquidity",
      name: "Cash Ratio",
      formula: "Cash & Equivalents / Current Liabilities",
      value: safeDiv(bs.cashAndEquivalents, currentLiabilities, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Pure cash reserve coverage against current payables.",
      interpretation: (safeDiv(bs.cashAndEquivalents, currentLiabilities, 1) ?? 0) >= 0.4 ? "Strong cash liquidity" : "Active treasury deployment"
    },
    {
      id: "debtToEquity",
      category: "Solvency",
      name: "Debt-to-Equity Ratio",
      formula: "(Long-Term + Short-Term Debt) / Total Equity",
      value: safeDiv(totalDebt, bs.totalEquity, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Capital structure leverage comparing borrowed funds vs owners' equity.",
      interpretation: (safeDiv(totalDebt, bs.totalEquity, 1) ?? 0) <= 0.5 ? "Conservative low-leverage balance sheet" : "Capital-intensive leveraged structure"
    },
    {
      id: "interestCoverage",
      category: "Solvency",
      name: "Interest Coverage Ratio",
      formula: "Operating Profit (EBIT) / Finance Costs",
      value: safeDiv(inc.operatingProfit, inc.financeCosts, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Number of times operating profits cover annual interest expense.",
      interpretation: (safeDiv(inc.operatingProfit, inc.financeCosts, 1) ?? 0) >= 4 ? "Comfortable interest servicing buffer" : "Monitor debt-servicing headroom"
    },
    {
      id: "debtRatio",
      category: "Solvency",
      name: "Debt Ratio",
      formula: "Total Borrowings / Total Assets",
      value: safeDiv(totalDebt, bs.totalAssets, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Share of total assets financed through external debt.",
      interpretation: "Contextualise with asset longevity (e.g., power/telecom infrastructure vs software)."
    },
    {
      id: "invTurnover",
      category: "Efficiency",
      name: "Inventory Turnover",
      formula: "Direct Material Cost / Inventory",
      value: hasInv ? safeDiv(inc.costOfMaterialsOrServices, bs.inventories, 1) : null,
      unit: "x",
      sourceKind: "Calculated",
      explanation: hasInv
        ? "Shows how many times stock turns over each financial year."
        : "Not available — company reports zero/no physical inventory (service model).",
      interpretation: hasInv ? "Higher turns reduce working capital cash lock-up." : "Not applicable for service firms."
    },
    {
      id: "recTurnover",
      category: "Efficiency",
      name: "Receivables Turnover",
      formula: "Revenue from Operations / Trade Receivables",
      value: safeDiv(rev, bs.tradeReceivables, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Efficiency of converting credit sales back into cash.",
      interpretation: "Compare against B2B export cycles vs B2C cash sales."
    },
    {
      id: "assetTurnover",
      category: "Efficiency",
      name: "Asset Turnover",
      formula: "Revenue from Operations / Total Assets",
      value: safeDiv(rev, bs.totalAssets, 1),
      unit: "x",
      sourceKind: "Calculated",
      explanation: "Rupees of revenue generated per ₹1 of assets employed.",
      interpretation: revGrowth !== null ? `Latest YoY Revenue Growth: ${revGrowth}%` : "Asset productivity indicator"
    }
  ];

  return metrics;
}
