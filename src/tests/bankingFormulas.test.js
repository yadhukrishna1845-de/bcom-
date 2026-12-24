import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateEMI,
  calculateFOIR,
  calculateLTV,
  generateAmortizationSchedule,
  assessEducationalCreditRisk
} from "../utils/bankingFormulas.js";

test("EMI calculation and zero-interest handling", () => {
  const emi = calculateEMI(1000000, 12, 12);
  assert.equal(emi.valid, true);
  assert.ok(Math.abs(emi.emi - 88848.79) < 0.05);

  const zeroEmi = calculateEMI(120000, 0, 12);
  assert.equal(zeroEmi.emi, 10000);
  assert.equal(zeroEmi.totalInterest, 0);
});

test("FOIR, LTV, and Amortization schedule close cleanly at 0", () => {
  assert.equal(calculateFOIR(100000, 15000, 25000).foirPct, 40);
  assert.equal(calculateLTV(4000000, 5000000).ltvPct, 80);

  const sched = generateAmortizationSchedule(120000, 10, 12);
  assert.equal(sched.valid, true);
  assert.equal(sched.schedule.length, 12);
  assert.equal(sched.schedule[11].closingBalance, 0);
});

test("Credit risk classification separates low vs high risk", () => {
  const low = assessEducationalCreditRisk({
    monthlyIncome: 150000, existingEmis: 10000, loanAmount: 3000000,
    annualRatePct: 8.5, tenureMonths: 240, propertyValue: 5000000,
    creditHistory: "strong", employmentStability: "stable"
  });
  assert.equal(low.riskCategory, "Lower Risk");

  const high = assessEducationalCreditRisk({
    monthlyIncome: 50000, existingEmis: 20000, loanAmount: 1000000,
    annualRatePct: 14, tenureMonths: 24, propertyValue: 1050000,
    creditHistory: "weak", employmentStability: "volatile"
  });
  assert.equal(high.riskCategory, "Higher Risk");
});
