import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { calculateIncomeTax, compareTaxRegimes } from "../utils/incomeTaxFormulas.js";

const taxRules = JSON.parse(fs.readFileSync("c:/Users/yadhu/bcom-career-hub/src/data/taxRules.json", "utf8"));

test("FY 2024-25 New Regime Sec 115BAC with ₹75,000 standard deduction", () => {
  const res = calculateIncomeTax({
    financialYear: "FY 2024-25",
    salaryIncome: 1175000,
    otherIncome: 0,
    deductions: 150000,
    regime: "new"
  }, taxRules);
  assert.equal(res.valid, true);
  assert.equal(res.taxableIncome, 1100000);
  assert.equal(res.grossSlabTax, 65000); // 4L*5% (20k) + 3L*10% (30k) + 1L*15% (15k)
  assert.equal(res.cess, 2600);
  assert.equal(res.finalTax, 67600);
});

test("Section 87A rebate eliminates tax up to ₹7,00,000 in New Regime", () => {
  const res = calculateIncomeTax({ financialYear: "FY 2024-25", salaryIncome: 750000, regime: "new" }, taxRules);
  assert.equal(res.taxableIncome, 675000);
  assert.equal(res.finalTax, 0);
});

test("Old vs New regime comparison & configurable FY 2023-24", () => {
  const cmp = compareTaxRegimes({
    financialYear: "FY 2024-25",
    salaryIncome: 1175000,
    deductions: 250000,
    exemptions: 200000
  }, taxRules);
  assert.equal(cmp.valid, true);
  assert.equal(cmp.lowerRegime, "Old Regime");
  assert.equal(cmp.oldRegime.finalTax, 49400);
  assert.equal(cmp.newRegime.finalTax, 67600);

  const fy23 = calculateIncomeTax({ financialYear: "FY 2023-24", salaryIncome: 950000, regime: "new" }, taxRules);
  assert.equal(fy23.standardDeduction, 50000);
  assert.equal(fy23.taxableIncome, 900000);
});
