/**
 * Pure Financial Statement Ratio Analyzer formulas with division-by-zero safety.
 */

function safeDivide(num, den, zeroReason) {
  if (!Number.isFinite(num) || !Number.isFinite(den)) {
    return { value: null, error: "Missing or invalid input." };
  }
  if (Math.abs(den) < 1e-9) {
    return { value: null, error: zeroReason || "Division by zero (denominator is 0)." };
  }
  return { value: num / den, error: null };
}

function round2(n) {
  return n === null ? null : Math.round(n * 100) / 100;
}

export function validateFinancialStatement(stmt) {
  const required = ["currentAssets", "inventory", "currentLiabilities", "totalAssets", "equity", "revenue", "cogs", "grossProfit", "ebit", "netProfit"];
  const missing = [];
  const negativeErrors = [];

  for (const k of required) {
    const raw = stmt?.[k];
    if (raw === "" || raw === null || raw === undefined || !Number.isFinite(Number(raw))) {
      missing.push(k);
    }
  }
  for (const nonNeg of ["currentAssets", "inventory", "currentLiabilities", "totalAssets", "revenue", "cogs"]) {
    if (stmt?.[nonNeg] !== "" && Number(stmt?.[nonNeg]) < 0) {
      negativeErrors.push(`${nonNeg} cannot be negative.`);
    }
  }
  return {
    valid: missing.length === 0 && negativeErrors.length === 0,
    missing,
    errors: negativeErrors
  };
}

export function computeFinancialRatios(stmt) {
  const validation = validateFinancialStatement(stmt);
  if (!validation.valid) {
    return {
      valid: false,
      error: validation.errors.length
        ? validation.errors.join(" ")
        : `Missing required financial fields: ${validation.missing.join(", ")}`,
      ratios: []
    };
  }

  const ca = Number(stmt.currentAssets);
  const inv = Number(stmt.inventory);
  const prepaid = Number(stmt.prepaidExpenses || 0);
  const cl = Number(stmt.currentLiabilities);
  const ta = Number(stmt.totalAssets);
  const eq = Number(stmt.equity);
  const debt = Number(stmt.longTermDebt || 0);
  const rev = Number(stmt.revenue);
  const cogs = Number(stmt.cogs);
  const gp = Number(stmt.grossProfit);
  const ebit = Number(stmt.ebit);
  const np = Number(stmt.netProfit);
  const intExp = Number(stmt.interestExpense || 0);

  const cr = safeDivide(ca, cl, "Current Liabilities is 0.");
  const qr = safeDivide(ca - inv - prepaid, cl, "Current Liabilities is 0.");
  const gpm = safeDivide(gp * 100, rev, "Revenue is 0.");
  const npm = safeDivide(np * 100, rev, "Revenue is 0.");
  const roa = safeDivide(np * 100, ta, "Total Assets is 0.");
  const roe = safeDivide(np * 100, eq, "Shareholders' Equity is 0.");
  const de = safeDivide(debt, eq, "Shareholders' Equity is 0.");
  const icr = safeDivide(ebit, intExp, "Interest Expense is 0 (debt-free or zero interest).");
  const invTurn = safeDivide(cogs, inv, "Inventory is 0 (common in service/IT firms).");
  const assetTurn = safeDivide(rev, ta, "Total Assets is 0.");

  const ratios = [
    {
      id: "currentRatio",
      name: "Current Ratio",
      category: "Liquidity",
      formula: "Current Assets / Current Liabilities",
      value: round2(cr.value),
      unit: "x",
      error: cr.error,
      benchmark: "Illustrative norm ~1.3x–2.0x (FMCG/IT may run leaner)",
      meaning: "Measures short-term ability to meet obligations due within 12 months."
    },
    {
      id: "quickRatio",
      name: "Quick Ratio",
      category: "Liquidity",
      formula: Number(stmt.prepaidExpenses || 0) > 0
        ? "(Current Assets − Inventory − Prepaid Expenses) / Current Liabilities"
        : "(Current Assets − Inventory) / Current Liabilities",
      value: round2(qr.value),
      unit: "x",
      error: qr.error,
      benchmark: "Illustrative norm >= 1.0x",
      meaning: "Tests immediate liquidity excluding slower-moving inventory."
    },
    {
      id: "grossProfitMargin",
      name: "Gross Profit Margin",
      category: "Profitability",
      formula: "(Gross Profit / Revenue) × 100",
      value: round2(gpm.value),
      unit: "%",
      error: gpm.error,
      benchmark: "Varies widely by sector (IT/Pharma higher than Retail/Auto)",
      meaning: "Shows core production/service margin before operating overheads."
    },
    {
      id: "netProfitMargin",
      name: "Net Profit Margin",
      category: "Profitability",
      formula: "(Net Profit / Revenue) × 100",
      value: round2(npm.value),
      unit: "%",
      error: npm.error,
      benchmark: "Compare against sector peers (e.g., IT >15%, Retail ~3–8%)",
      meaning: "Share of every revenue rupee converted into bottom-line profit."
    },
    {
      id: "roa",
      name: "Return on Assets (ROA)",
      category: "Profitability",
      formula: "(Net Profit / Total Assets) × 100",
      value: round2(roa.value),
      unit: "%",
      error: roa.error,
      benchmark: "Higher indicates efficient asset utilization",
      meaning: "Measures profit generated per rupee of balance-sheet assets."
    },
    {
      id: "roe",
      name: "Return on Equity (ROE)",
      category: "Profitability",
      formula: "(Net Profit / Shareholders' Equity) × 100",
      value: round2(roe.value),
      unit: "%",
      error: roe.error,
      benchmark: "Illustrative target >15% for healthy capital return",
      meaning: "Shows return earned on equity shareholders' capital."
    },
    {
      id: "debtToEquity",
      name: "Debt-to-Equity Ratio",
      category: "Solvency",
      formula: "Long-Term Debt / Shareholders' Equity",
      value: round2(de.value),
      unit: "x",
      error: de.error,
      benchmark: "Lower implies lower financial leverage; capex firms carry more",
      meaning: "Measures balance between borrowed funds and owner capital."
    },
    {
      id: "interestCoverage",
      name: "Interest Coverage Ratio",
      category: "Solvency",
      formula: "EBIT / Interest Expense",
      value: round2(icr.value),
      unit: "x",
      error: icr.error,
      benchmark: "Illustrative comfort >= 2.5x",
      meaning: "How many times operating profit covers annual interest obligations."
    },
    {
      id: "inventoryTurnover",
      name: "Inventory Turnover",
      category: "Efficiency",
      formula: "Cost of Goods Sold / Inventory",
      value: round2(invTurn.value),
      unit: "x",
      error: invTurn.error,
      benchmark: "Higher in FMCG; N/A for zero-inventory IT service firms",
      meaning: "How many times inventory is sold and replaced during the period."
    },
    {
      id: "assetTurnover",
      name: "Asset Turnover",
      category: "Efficiency",
      formula: "Revenue / Total Assets",
      value: round2(assetTurn.value),
      unit: "x",
      error: assetTurn.error,
      benchmark: "Depends on asset intensity of the industry",
      meaning: "Revenue generated per rupee of total assets deployed."
    }
  ];

  return {
    valid: true,
    error: null,
    ratios
  };
}
