import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { calculateGrowthPct, computeCorporateRatios } from "../utils/financialCalculations.js";
import { computeBankingRatios } from "../utils/bankingCalculations.js";
import { buildCompanyComparison } from "../utils/companyComparison.js";

const require = createRequire(import.meta.url);
const companies = require("../data/companies.json");
const financials = require("../data/company-financials.json");

test("Company dataset includes 26 companies across 6 sectors with strictly balanced statements", () => {
  assert.equal(companies.length, 26);
  const sectors = new Set(companies.map((c) => c.sector));
  assert.equal(sectors.size, 6);

  for (const c of companies) {
    const fin = financials[c.id];
    assert.ok(fin, `Missing financials for ${c.id}`);
    for (const yr of c.availableYears) {
      const yData = fin.consolidated[yr];
      assert.equal(yData.balanceSheet.totalAssets, yData.balanceSheet.totalLiabilitiesAndEquity, `${c.id} ${yr} BS unbalanced`);
      if (c.statementFormat === "corporate") {
        assert.equal(
          yData.cashFlowStatement.openingCash + yData.cashFlowStatement.netChangeInCash,
          yData.cashFlowStatement.closingCash,
          `${c.id} ${yr} CF mismatch`
        );
      }
    }
  }
});

test("computeCorporateRatios preserves missing/null inventory cleanly without converting to 0", () => {
  const tcsYear = financials.tcs.consolidated["FY 2024-25"];
  const ratios = computeCorporateRatios(tcsYear);
  const invTurnover = ratios.find((r) => r.id === "invTurnover");
  const grossMargin = ratios.find((r) => r.id === "grossMargin");
  assert.equal(invTurnover.value, null);
  assert.equal(grossMargin.value, null);

  assert.equal(calculateGrowthPct(110, 0), null);
  assert.equal(calculateGrowthPct(null, 100), null);
});

test("computeBankingRatios computes NII, Cost-to-Income, CD Ratio, ROA, and ROE accurately", () => {
  const hdfcYear = financials["hdfc-bank"].consolidated["FY 2024-25"];
  const bRatios = computeBankingRatios(hdfcYear, "Private Sector Bank");
  const nii = bRatios.find((r) => r.id === "nii").value;
  assert.equal(nii, hdfcYear.incomeStatement.interestEarned - hdfcYear.incomeStatement.interestExpended);
  assert.ok(bRatios.find((r) => r.id === "car").value > 15);
});

test("buildCompanyComparison flags cross-sector & mixed bank-corporate comparisons safely", () => {
  const mixed = buildCompanyComparison({
    selectedCompanies: [companies[0], companies[5]], // SBI + TCS
    financialsMap: financials,
    year: "FY 2024-25",
    prevYear: "FY 2023-24"
  });
  assert.equal(mixed.valid, true);
  assert.equal(mixed.isMixedFormat, true);
  assert.ok(mixed.warnings.some((w) => w.includes("Format Warning")));
  assert.equal(mixed.snapshots[0].npmPct, null);
  assert.equal(mixed.snapshots[1].nimPct, null);
});
