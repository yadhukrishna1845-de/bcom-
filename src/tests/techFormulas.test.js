import test from "node:test";
import assert from "node:assert/strict";
import { parseCsvSafe } from "../utils/csvParser.js";
import { computeKpiAggregation, groupRowsForChart } from "../utils/kpiCalculations.js";
import { checkThreeWayMatch, generateP2PAccountingEntries } from "../utils/sapP2PValidation.js";
import { calculateCampaignMetrics } from "../utils/campaignFormulas.js";
import { validateOrderTransition, computeEcommerceAnalytics } from "../utils/ecommerceValidation.js";
import { runThreeStatementModel } from "../utils/financialModelEngine.js";
import { validateBalanceSheet } from "../utils/balanceSheetValidation.js";
import { buildCsvString } from "../utils/csvExport.js";

test("csvParser & kpiCalculations parse CSV, detect duplicates, and aggregate KPIs", () => {
  const csv = "Region,Sales,Orders\nSouth,1000,10\nNorth,2000,20\nSouth,1000,10";
  const parsed = parseCsvSafe(csv);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.rowCount, 3);
  assert.equal(parsed.duplicateRowsCount, 1);

  const sumSales = computeKpiAggregation(parsed.rows, "Sales", "sum");
  assert.equal(sumSales.value, 4000);
  const grouped = groupRowsForChart(parsed.rows, "Region", "Sales", "sum");
  assert.equal(grouped.find((g) => g.name === "South").value, 2000);
});

test("sapP2PValidation catches quantity/price mismatches and generates balanced P2P entries", () => {
  const mismatch = checkThreeWayMatch({
    poQty: 100, poPrice: 50, grQty: 80, invoiceQty: 100, invoiceUnitPrice: 60, invoiceNumber: "INV-1"
  });
  assert.equal(mismatch.matched, false);
  assert.ok(mismatch.errors.length >= 2);

  const clean = checkThreeWayMatch({
    poQty: 100, poPrice: 50, grQty: 100, invoiceQty: 100, invoiceUnitPrice: 50, invoiceNumber: "INV-2"
  });
  assert.equal(clean.matched, true);

  const acc = generateP2PAccountingEntries({ grQty: 100, unitPrice: 100, gstRatePct: 18 });
  assert.equal(acc.totalPayable, 11800);
  assert.equal(acc.entries.length, 3);
});

test("campaignFormulas computes CTR, CPC, CPA, ROAS, and Profit ROI accurately", () => {
  const res = calculateCampaignMetrics({
    budget: 50000,
    impressions: 100000,
    clicks: 2500,
    conversions: 100,
    aov: 2000,
    productCostPerConversion: 500
  });
  assert.equal(res.valid, true);
  assert.equal(res.ctrPct, 2.5);
  assert.equal(res.conversionRatePct, 4);
  assert.equal(res.cpc, 20);
  assert.equal(res.cpa, 500);
  assert.equal(res.roas, 4);
  // Revenue 200,000, Total cost = 50k + 50k = 100k -> Profit = 100k -> ROI = 100%
  assert.equal(res.roiPct, 100);
});

test("ecommerceValidation prevents unpaid dispatches & stock overselling", () => {
  const unpaid = validateOrderTransition({ id: "O1", paymentStatus: "Pending", stage: "New Order", qty: 1, sku: "S1" }, "Dispatched");
  assert.equal(unpaid.valid, false);

  const shortage = validateOrderTransition(
    { id: "O2", paymentStatus: "Paid", stage: "Payment Verified", qty: 5, sku: "S1" },
    "Processing",
    { S1: { available: 2 } }
  );
  assert.equal(shortage.valid, false);

  const stats = computeEcommerceAnalytics([{ stage: "Delivered", returnStatus: "None" }, { stage: "New Order", returnStatus: "Return Requested" }]);
  assert.equal(stats.deliveredPct, 50);
  assert.equal(stats.returnPct, 50);
});

test("financialModelEngine ties all 5 projected years cleanly with zero Balance Sheet difference", () => {
  const model = runThreeStatementModel({
    yearsCount: 5,
    baseYearRevenue: 3200,
    openingBalanceSheet: {
      cash: 500, accountsReceivable: 400, inventory: 300, otherCurrentAssets: 100, ppeNet: 1700,
      accountsPayable: 250, shortTermDebt: 150, longTermDebt: 1000, shareCapital: 1000, retainedEarnings: 600
    },
    assumptions: {
      revenueGrowthPct: 12, cogsPctOfRevenue: 62, opexPctOfRevenue: 18, depreciationPctOfGrossPpe: 10,
      interestRatePct: 9, taxRatePct: 25, capexPctOfRevenue: 7, arDays: 45, invDays: 55, apDays: 40,
      annualDebtRepayment: 80, newDebtIssued: 50, dividendPayoutPct: 20
    }
  });
  assert.equal(model.valid, true);
  assert.equal(model.periods.length, 5);

  for (const p of model.periods) {
    const check = validateBalanceSheet(p.balanceSheet);
    assert.equal(check.balanced, true, `${p.year} diff=${check.difference}`);
  }

  const unbalanced = validateBalanceSheet({ cash: 100, ppeNet: 100, accountsPayable: 50, shareCapital: 100 });
  assert.equal(unbalanced.balanced, false);
  assert.equal(unbalanced.difference, 50);

  const csvStr = buildCsvString(["Account", "Amount"], [{ Account: "Cash, Bank", Amount: 500 }]);
  assert.match(csvStr, /"Cash, Bank",500/);
});
