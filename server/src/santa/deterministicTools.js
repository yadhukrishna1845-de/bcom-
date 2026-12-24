import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TAX_RULES_PATH = path.resolve(__dirname, "../../../src/data/taxRules.json");

let cachedTaxRules = null;
function loadTaxRules() {
  if (!cachedTaxRules && fs.existsSync(TAX_RULES_PATH)) {
    cachedTaxRules = JSON.parse(fs.readFileSync(TAX_RULES_PATH, "utf-8"));
  }
  return cachedTaxRules;
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function formatINR(n) {
  return `INR ${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function parseLabeledNumber(text, labels) {
  for (const label of labels) {
    // Supports patterns like: "CA = 180000", "Current Assets: Rs. 1,80,000", "cost 100000", "rate 18%"
    const re = new RegExp(
      `(?:^|[^a-z0-9])${label}\\s*(?:is|of|at|=|:|as)?\\s*(?:rs\\.?|inr|₹)?\\s*(-?\\d[\\d,]*(?:\\.\\d+)?)`,
      "i"
    );
    const m = text.match(re);
    if (m) {
      const cleaned = Number(m[1].replace(/,/g, ""));
      if (Number.isFinite(cleaned)) return cleaned;
    }
  }
  return null;
}

function computeSlabTax(taxableIncome, slabs) {
  let prev = 0;
  let tax = 0;
  for (const s of slabs) {
    const cap = s.upTo === null ? Infinity : s.upTo;
    if (taxableIncome > prev) {
      const chunk = Math.min(taxableIncome, cap) - prev;
      tax += chunk * s.rate;
    }
    prev = cap;
    if (taxableIncome <= cap) break;
  }
  return Math.round(tax);
}

/**
 * 1. Balance Sheet / Trial Balance / Dr=Cr Reconciliation Check
 */
export function runReconciliationTool(message) {
  const assets = parseLabeledNumber(message, ["total assets", "assets"]);
  const liabilities = parseLabeledNumber(message, ["total liabilities", "liabilities"]);
  const equity = parseLabeledNumber(message, ["shareholders equity", "equity", "capital"]);

  if (assets !== null && liabilities !== null && equity !== null) {
    const rhs = round2(liabilities + equity);
    const diff = round2(assets - rhs);
    const balanced = Math.abs(diff) < 0.01;
    const hints = [];
    if (!balanced) {
      const absDiff = Math.abs(diff);
      if (absDiff % 2 === 0) {
        hints.push(`Difference (${formatINR(absDiff)}) is divisible by 2 — check for an item of ${formatINR(absDiff / 2)} posted on the wrong side (Dr/Cr).`);
      }
      if (Math.round(absDiff) % 9 === 0 && Math.round(absDiff) > 0) {
        hints.push(`Difference (${formatINR(absDiff)}) is divisible by 9 — check for a digit transposition error (e.g., 540 written as 450).`);
      }
    }
    return {
      toolName: "reconciliation_check",
      sourceId: "SRC-ACC-DOUBLE-ENTRY",
      jurisdictionOrStandard: "India / ICAI Schedule III Accounting Equation",
      formula: "Total Assets - (Total Liabilities + Equity) = 0",
      inputs: { assets, liabilities, equity },
      steps: [
        `Assets = ${formatINR(assets)}`,
        `Liabilities + Equity = ${formatINR(liabilities)} + ${formatINR(equity)} = ${formatINR(rhs)}`,
        `Difference = ${formatINR(diff)}`
      ],
      result: {
        balanced,
        difference: diff,
        diagnosticHints: hints
      },
      summaryText: balanced
        ? `Balance Sheet Equation BALANCED: ${formatINR(assets)} Assets = ${formatINR(rhs)} (Liabilities + Equity).`
        : `Balance Sheet IMBALANCED by ${formatINR(diff)} (${formatINR(assets)} Assets vs ${formatINR(rhs)} L+E). ${hints.join(" ")}`
    };
  }

  const debit = parseLabeledNumber(message, ["total debit", "total dr", "debit", "dr"]);
  const credit = parseLabeledNumber(message, ["total credit", "total cr", "credit", "cr"]);
  if (debit !== null && credit !== null) {
    const diff = round2(debit - credit);
    const balanced = Math.abs(diff) < 0.01;
    const absDiff = Math.abs(diff);
    const hints = [];
    if (!balanced) {
      if (absDiff % 2 === 0) {
        hints.push(`Check whether ${formatINR(absDiff / 2)} was posted to the wrong side (Debit vs Credit).`);
      }
      if (Math.round(absDiff) % 9 === 0 && Math.round(absDiff) > 0) {
        hints.push(`Difference is divisible by 9 — check for swapped digits (transposition error).`);
      }
    }
    return {
      toolName: "trial_balance_check",
      sourceId: "SRC-ACC-DOUBLE-ENTRY",
      jurisdictionOrStandard: "India / Double-Entry Accounting Rule",
      formula: "Total Debits (Dr) = Total Credits (Cr)",
      inputs: { debit, credit },
      steps: [`Total Dr = ${formatINR(debit)}`, `Total Cr = ${formatINR(credit)}`, `Variance = ${formatINR(diff)}`],
      result: { balanced, difference: diff, diagnosticHints: hints },
      summaryText: balanced
        ? `Journal / Trial Balance TALLIED: Total Dr (${formatINR(debit)}) equals Total Cr (${formatINR(credit)}).`
        : `Out of balance by ${formatINR(absDiff)} (Dr ${formatINR(debit)} vs Cr ${formatINR(credit)}). ${hints.join(" ")}`
    };
  }

  return null;
}

/**
 * 2. Depreciation Calculator (SLM & WDV)
 */
export function runDepreciationTool(message) {
  const lower = message.toLowerCase();
  if (!/(depreciation|slm|straight[- ]line|wdv|written[- ]down)/i.test(lower)) return null;

  const cost = parseLabeledNumber(message, ["original cost", "asset cost", "cost", "value"]);
  if (cost === null || cost <= 0) return null;

  const salvage = parseLabeledNumber(message, ["salvage value", "residual value", "scrap value", "salvage", "residual", "scrap"]) ?? 0;
  const life = parseLabeledNumber(message, ["useful life", "life", "years"]);
  const rate = parseLabeledNumber(message, ["wdv rate", "depreciation rate", "rate"]);

  if (/(wdv|written[- ]down)/i.test(lower) && rate !== null && rate > 0 && rate <= 100) {
    const yrs = Math.min(20, Math.max(1, Math.round(life || 1)));
    let bv = cost;
    const schedule = [];
    for (let y = 1; y <= yrs; y++) {
      const dep = round2((bv * rate) / 100);
      bv = round2(bv - dep);
      schedule.push({ year: y, depreciation: dep, closingBookValue: bv });
    }
    return {
      toolName: "depreciation_wdv",
      sourceId: "SRC-ACC-DOUBLE-ENTRY",
      jurisdictionOrStandard: "India / AS 10 & Ind AS 16 (WDV Method)",
      formula: "Annual WDV Depreciation = Opening Book Value * (Rate% / 100)",
      inputs: { cost, ratePct: rate, years: yrs },
      steps: schedule.map((r) => `Year ${r.year}: Depreciation = ${formatINR(r.depreciation)}, Closing Book Value = ${formatINR(r.closingBookValue)}`),
      result: { year1Depreciation: schedule[0].depreciation, finalBookValue: bv, schedule },
      summaryText: `WDV (${rate}% on ${formatINR(cost)}): Year 1 Depreciation = ${formatINR(schedule[0].depreciation)}; Closing Book Value after ${yrs} yr(s) = ${formatINR(bv)}.`
    };
  }

  if (life !== null && life > 0) {
    if (salvage < 0 || salvage >= cost) {
      return {
        toolName: "depreciation_slm",
        sourceId: "SRC-ACC-DOUBLE-ENTRY",
        jurisdictionOrStandard: "India / AS 10 (SLM Method)",
        formula: "Annual SLM Depreciation = (Cost - Salvage) / Useful Life",
        inputs: { cost, salvage, life },
        steps: ["Validation Error: Salvage value must be >= 0 and strictly less than Original Cost."],
        result: { error: "Invalid salvage value relative to cost" },
        summaryText: "Cannot compute SLM depreciation because salvage value must be non-negative and less than asset cost."
      };
    }
    const annualDep = round2((cost - salvage) / life);
    const ratePct = round2((annualDep / cost) * 100);
    return {
      toolName: "depreciation_slm",
      sourceId: "SRC-ACC-DOUBLE-ENTRY",
      jurisdictionOrStandard: "India / AS 10 & Ind AS 16 (Straight-Line Method)",
      formula: "Annual Depreciation = (Original Cost - Salvage Value) / Useful Life",
      inputs: { cost, salvage, life },
      steps: [
        `Depreciable Base = ${formatINR(cost)} - ${formatINR(salvage)} = ${formatINR(cost - salvage)}`,
        `Annual Depreciation = ${formatINR(cost - salvage)} / ${life} years = ${formatINR(annualDep)}`,
        `Implied SLM Rate on Cost = ${ratePct}%`
      ],
      result: { annualDepreciation: annualDep, impliedRatePct: ratePct },
      summaryText: `SLM Annual Depreciation = ${formatINR(annualDep)} (${ratePct}% of cost per year over ${life} years).`
    };
  }

  return null;
}

/**
 * 3. Financial Ratio Calculator
 */
export function runRatioTool(message) {
  const lower = message.toLowerCase();
  if (!/(current ratio|quick ratio|acid[- ]test|debt[- ]to[- ]equity|net profit margin|roe|roa)/i.test(lower)) {
    return null;
  }

  const ca = parseLabeledNumber(message, ["current assets", "ca"]);
  const cl = parseLabeledNumber(message, ["current liabilities", "cl"]);
  const inv = parseLabeledNumber(message, ["inventory", "inventories", "stock"]) ?? 0;
  const prepaid = parseLabeledNumber(message, ["prepaid expenses", "prepaid"]) ?? 0;

  if ((lower.includes("current ratio") || lower.includes("quick ratio") || lower.includes("acid")) && ca !== null && cl !== null) {
    if (cl === 0) {
      return {
        toolName: "liquidity_ratios",
        sourceId: "SRC-FIN-RATIOS-BANKING",
        jurisdictionOrStandard: "India / ICAI Corporate Financial Ratios",
        formula: "Current Ratio = Current Assets / Current Liabilities",
        inputs: { currentAssets: ca, currentLiabilities: cl, inventory: inv, prepaid },
        steps: ["Current Liabilities = 0 -> Liquidity ratios are undefined (division by zero)."],
        result: { currentRatio: null, quickRatio: null, error: "Division by zero" },
        summaryText: "Current Ratio and Quick Ratio are Undefined because Current Liabilities is 0."
      };
    }
    const currentRatio = round2(ca / cl);
    const quickAssets = round2(ca - inv - prepaid);
    const quickRatio = round2(quickAssets / cl);
    return {
      toolName: "liquidity_ratios",
      sourceId: "SRC-FIN-RATIOS-BANKING",
      jurisdictionOrStandard: "India / ICAI Corporate Financial Ratios",
      formula: "Current Ratio = CA / CL; Quick Ratio = (CA - Inventory - Prepaid) / CL",
      inputs: { currentAssets: ca, currentLiabilities: cl, inventory: inv, prepaid },
      steps: [
        `Current Ratio = ${ca} / ${cl} = ${currentRatio}x`,
        `Quick Assets = ${ca} - ${inv} - ${prepaid} = ${quickAssets}`,
        `Quick Ratio = ${quickAssets} / ${cl} = ${quickRatio}x`
      ],
      result: { currentRatio, quickRatio },
      summaryText: `Current Ratio = ${currentRatio}x; Quick Ratio = ${quickRatio}x.`
    };
  }

  const debt = parseLabeledNumber(message, ["total debt", "debt"]);
  const equity = parseLabeledNumber(message, ["shareholders equity", "equity", "net worth"]);
  if (lower.includes("debt") && debt !== null && equity !== null) {
    if (equity === 0) {
      return {
        toolName: "debt_to_equity",
        sourceId: "SRC-FIN-RATIOS-BANKING",
        jurisdictionOrStandard: "India / ICAI Corporate Financial Ratios",
        formula: "Debt-to-Equity = Total Debt / Shareholders' Equity",
        inputs: { debt, equity },
        steps: ["Shareholders' Equity = 0 -> Ratio is undefined."],
        result: { debtToEquity: null },
        summaryText: "Debt-to-Equity Ratio is Undefined because Equity is 0."
      };
    }
    const dte = round2(debt / equity);
    return {
      toolName: "debt_to_equity",
      sourceId: "SRC-FIN-RATIOS-BANKING",
      jurisdictionOrStandard: "India / ICAI Corporate Financial Ratios",
      formula: "Debt-to-Equity = Total Debt / Shareholders' Equity",
      inputs: { debt, equity },
      steps: [`Debt-to-Equity = ${debt} / ${equity} = ${dte}x`],
      result: { debtToEquity: dte },
      summaryText: `Debt-to-Equity Ratio = ${dte}x.`
    };
  }

  const netProfit = parseLabeledNumber(message, ["net profit", "pat", "profit"]);
  const revenue = parseLabeledNumber(message, ["revenue", "sales", "turnover"]);
  if (lower.includes("margin") && netProfit !== null && revenue !== null && revenue !== 0) {
    const npm = round2((netProfit / revenue) * 100);
    return {
      toolName: "net_profit_margin",
      sourceId: "SRC-FIN-RATIOS-BANKING",
      jurisdictionOrStandard: "India / ICAI Corporate Financial Ratios",
      formula: "Net Profit Margin (%) = (Net Profit / Revenue) * 100",
      inputs: { netProfit, revenue },
      steps: [`Net Profit Margin = (${netProfit} / ${revenue}) * 100 = ${npm}%`],
      result: { netProfitMarginPct: npm },
      summaryText: `Net Profit Margin = ${npm}%.`
    };
  }

  if (lower.includes("roe") && netProfit !== null && equity !== null && equity !== 0) {
    const roe = round2((netProfit / equity) * 100);
    return {
      toolName: "roe",
      sourceId: "SRC-FIN-RATIOS-BANKING",
      jurisdictionOrStandard: "India / ICAI Corporate & Banking Ratios",
      formula: "ROE (%) = (Net Profit / Shareholders' Equity) * 100",
      inputs: { netProfit, equity },
      steps: [`ROE = (${netProfit} / ${equity}) * 100 = ${roe}%`],
      result: { roePct: roe },
      summaryText: `Return on Equity (ROE) = ${roe}%.`
    };
  }

  return null;
}

/**
 * 4. GST Calculator (Intra/Inter-state & ITC Offset)
 */
export function runGstTool(message) {
  const lower = message.toLowerCase();
  if (!/(gst|cgst|sgst|igst)/i.test(lower)) return null;

  const rate = parseLabeledNumber(message, ["gst rate", "rate", "at", "@"]) ??
    (() => {
      const m = lower.match(/(\d+(?:\.\d+)?)\s*%/);
      return m ? Number(m[1]) : null;
    })();

  const value = parseLabeledNumber(message, ["taxable value", "gross amount", "invoice", "amount", "value", "supply of", "on"]);
  if (value === null || rate === null || value < 0 || rate < 0 || rate > 100) return null;

  const itc = parseLabeledNumber(message, ["itc", "input tax credit", "input credit"]) ?? 0;
  const isInterState = /(inter[- ]state|igst|different state|cross[- ]state)/i.test(lower);
  const isInclusive = /(inclusive|gross)/i.test(lower);

  const taxableValue = isInclusive ? round2(value / (1 + rate / 100)) : round2(value);
  const outputGst = isInclusive ? round2(value - taxableValue) : round2((taxableValue * rate) / 100);
  const netCashPayable = round2(Math.max(0, outputGst - itc));
  const carryForwardItc = round2(Math.max(0, itc - outputGst));

  const split = isInterState
    ? { igst: outputGst, cgst: 0, sgst: 0 }
    : { igst: 0, cgst: round2(outputGst / 2), sgst: round2(outputGst / 2) };

  return {
    toolName: "gst_calculator",
    sourceId: "SRC-TAX-GST-IT-FY2425",
    jurisdictionOrStandard: "India / CBIC GST Educational Model",
    formula: isInterState
      ? "IGST = Taxable Value * Rate%; Net Payable = max(0, Output IGST - ITC)"
      : "CGST = SGST = (Taxable Value * Rate%) / 2; Net Payable = max(0, Output GST - ITC)",
    inputs: { taxableValue, ratePct: rate, supplyType: isInterState ? "Inter-State" : "Intra-State", itc },
    steps: [
      `Taxable Value = ${formatINR(taxableValue)} @ ${rate}% GST`,
      isInterState
        ? `Output IGST = ${formatINR(split.igst)}`
        : `Output CGST = ${formatINR(split.cgst)}, Output SGST = ${formatINR(split.sgst)} (Total GST = ${formatINR(outputGst)})`,
      `Net Cash GST Payable after ${formatINR(itc)} ITC = ${formatINR(netCashPayable)}`
    ],
    result: { taxableValue, outputGst, ...split, itc, netCashPayable, carryForwardItc },
    summaryText: `${isInterState ? "Inter-State (IGST)" : "Intra-State (CGST+SGST)"} on ${formatINR(taxableValue)} @ ${rate}%: Output GST = ${formatINR(outputGst)}${isInterState ? "" : ` (${formatINR(split.cgst)} CGST + ${formatINR(split.sgst)} SGST)`}; Net Cash Payable = ${formatINR(netCashPayable)}.`
  };
}

/**
 * 5. Income Tax Old vs New Regime (Sec 115BAC / 87A — backed by taxRules.json)
 */
export function runIncomeTaxTool(message) {
  const lower = message.toLowerCase();
  if (!/(income tax|115bac|tax regime|old regime|new regime|87a|salaried income)/i.test(lower)) return null;

  const grossIncome = parseLabeledNumber(message, [
    "gross salary",
    "annual salary",
    "salary",
    "annual income",
    "gross income",
    "taxable income",
    "income"
  ]);
  if (grossIncome === null || grossIncome < 0) return null;

  const fy = lower.includes("2023-24") || lower.includes("2023") ? "FY 2023-24" : "FY 2024-25";
  const rules = loadTaxRules();
  const fyCfg = rules?.financialYears?.[fy];
  if (!fyCfg) return null;

  const deductions = parseLabeledNumber(message, ["80c", "deductions", "deduction"]) ?? 0;

  // New Regime
  const newStdDed = fyCfg.newRegime.standardDeduction;
  const newTaxable = Math.max(0, grossIncome - newStdDed);
  let newBaseTax = computeSlabTax(newTaxable, fyCfg.newRegime.slabs);
  const newRebate = newTaxable <= fyCfg.newRegime.rebateLimit ? Math.min(newBaseTax, fyCfg.newRegime.rebateMax) : 0;
  newBaseTax = Math.max(0, newBaseTax - newRebate);
  const newTotalTax = Math.round(newBaseTax * (1 + fyCfg.cessRate));

  // Old Regime (<60 default)
  const oldStdDed = fyCfg.oldRegime.standardDeduction;
  const oldTaxable = Math.max(0, grossIncome - oldStdDed - deductions);
  let oldBaseTax = computeSlabTax(oldTaxable, fyCfg.oldRegime.slabsByAge.below60);
  const oldRebate = oldTaxable <= fyCfg.oldRegime.rebateLimit ? Math.min(oldBaseTax, fyCfg.oldRegime.rebateMax) : 0;
  oldBaseTax = Math.max(0, oldBaseTax - oldRebate);
  const oldTotalTax = Math.round(oldBaseTax * (1 + fyCfg.cessRate));

  const betterRegime = newTotalTax <= oldTotalTax ? "New Regime (Sec 115BAC)" : "Old Regime";
  return {
    toolName: "income_tax_comparator",
    sourceId: "SRC-TAX-GST-IT-FY2425",
    jurisdictionOrStandard: `India / Income Tax Act (${fy}, Salaried Below 60 Educational Model)`,
    formula: `New Regime: Income - ${formatINR(newStdDed)} Std Ded + Sec 87A up to ${formatINR(fyCfg.newRegime.rebateLimit)} + 4% Cess vs Old Regime`,
    inputs: { financialYear: fy, grossIncome, chapter6ADeductions: deductions },
    steps: [
      `New Regime: Taxable = ${formatINR(newTaxable)} | Tax + 4% Cess = ${formatINR(newTotalTax)}`,
      `Old Regime: Taxable = ${formatINR(oldTaxable)} | Tax + 4% Cess = ${formatINR(oldTotalTax)}`,
      `Lower Liability Under: ${betterRegime} (Difference: ${formatINR(Math.abs(oldTotalTax - newTotalTax))})`
    ],
    result: { fy, newTotalTax, oldTotalTax, betterRegime, savings: Math.abs(oldTotalTax - newTotalTax) },
    summaryText: `For ${fy} salaried gross ${formatINR(grossIncome)} (other deductions ${formatINR(deductions)}): New Regime Tax = ${formatINR(newTotalTax)}, Old Regime Tax = ${formatINR(oldTotalTax)}. Lower tax under ${betterRegime}.`
  };
}

/**
 * 6. Banking Credit (EMI, FOIR, LTV) & Operations (EOQ, CCC)
 */
export function runBankingAndOpsTool(message) {
  const lower = message.toLowerCase();

  if (/\bemi\b/i.test(lower)) {
    const P = parseLabeledNumber(message, ["principal", "loan amount", "loan", "amount"]);
    const annualRate = parseLabeledNumber(message, ["interest rate", "rate", "at"]) ??
      (() => {
        const m = lower.match(/(\d+(?:\.\d+)?)\s*%/);
        return m ? Number(m[1]) : null;
      })();
    let months = parseLabeledNumber(message, ["months", "tenure months"]);
    const years = parseLabeledNumber(message, ["years", "tenure years", "tenure"]);
    if (months === null && years !== null) months = Math.round(years * 12);

    if (P !== null && P > 0 && annualRate !== null && annualRate >= 0 && months !== null && months > 0) {
      const r = annualRate / 12 / 100;
      const emi = r === 0
        ? round2(P / months)
        : round2((P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
      const totalPayment = round2(emi * months);
      const totalInterest = round2(totalPayment - P);
      return {
        toolName: "emi_calculator",
        sourceId: "SRC-FIN-RATIOS-BANKING",
        jurisdictionOrStandard: "India / Banking Retail Loan Formula",
        formula: "EMI = P * r * (1+r)^n / ((1+r)^n - 1)",
        inputs: { principal: P, annualRatePct: annualRate, months },
        steps: [
          `Monthly Rate r = ${annualRate}% / 12 = ${round2(r * 100)}%`,
          `Monthly EMI = ${formatINR(emi)}`,
          `Total Interest over ${months} months = ${formatINR(totalInterest)}`
        ],
        result: { emi, totalPayment, totalInterest },
        summaryText: `Monthly EMI = ${formatINR(emi)} over ${months} months (Total Interest = ${formatINR(totalInterest)}).`
      };
    }
  }

  if (/\b(ccc|cash conversion cycle)\b/i.test(lower)) {
    const dio = parseLabeledNumber(message, ["dio", "inventory days"]);
    const dso = parseLabeledNumber(message, ["dso", "receivable days", "receivables days"]);
    const dpo = parseLabeledNumber(message, ["dpo", "payable days", "payables days"]);
    if (dio !== null && dso !== null && dpo !== null) {
      const ccc = round2(dio + dso - dpo);
      return {
        toolName: "cash_conversion_cycle",
        sourceId: "SRC-FIN-RATIOS-BANKING",
        jurisdictionOrStandard: "India / Corporate Working Capital Formula",
        formula: "CCC = DIO + DSO - DPO",
        inputs: { dio, dso, dpo },
        steps: [`CCC = ${dio} + ${dso} - ${dpo} = ${ccc} days`],
        result: { cccDays: ccc },
        summaryText: `Cash Conversion Cycle (CCC) = ${ccc} days (${dio} DIO + ${dso} DSO - ${dpo} DPO).`
      };
    }
  }

  if (/\b(eoq|economic order quantity)\b/i.test(lower)) {
    const D = parseLabeledNumber(message, ["annual demand", "demand", "d"]);
    const S = parseLabeledNumber(message, ["ordering cost", "order cost", "s"]);
    const H = parseLabeledNumber(message, ["holding cost", "carrying cost", "h"]);
    if (D !== null && D > 0 && S !== null && S > 0 && H !== null && H > 0) {
      const eoq = Math.round(Math.sqrt((2 * D * S) / H));
      return {
        toolName: "eoq_calculator",
        sourceId: "SRC-FIN-RATIOS-BANKING",
        jurisdictionOrStandard: "India / Cost Accounting & SCM Inventory Model",
        formula: "EOQ = sqrt((2 * D * S) / H)",
        inputs: { annualDemand: D, orderingCost: S, holdingCost: H },
        steps: [`EOQ = sqrt((2 * ${D} * ${S}) / ${H}) ≈ ${eoq} units`],
        result: { eoqUnits: eoq },
        summaryText: `Economic Order Quantity (EOQ) ≈ ${eoq} units.`
      };
    }
  }

  return null;
}

/**
 * Dispatcher running whichever deterministic commerce calculator matches the user prompt.
 */
export function executeDeterministicTools(message = "") {
  const clean = String(message || "");
  return (
    runReconciliationTool(clean) ||
    runDepreciationTool(clean) ||
    runRatioTool(clean) ||
    runGstTool(clean) ||
    runIncomeTaxTool(clean) ||
    runBankingAndOpsTool(clean) ||
    null
  );
}
