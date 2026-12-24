import test from "node:test";
import assert from "node:assert/strict";
import { calculatePortfolioAllocation, calculateCompoundFV, calculateSipFV } from "../utils/wealthFormulas.js";

test("Portfolio allocation sums to 100% and computes weighted return", () => {
  const res = calculatePortfolioAllocation([
    { name: "Equity", category: "Equity", amount: 600000, expectedReturnPct: 12, risk: "High" },
    { name: "Debt", category: "Debt", amount: 400000, expectedReturnPct: 7, risk: "Low" }
  ]);
  assert.equal(res.valid, true);
  assert.equal(res.weightedReturnPct, 10);
});

test("Compound FV and SIP FV", () => {
  const lump = calculateCompoundFV(100000, 10, 2, 1);
  assert.equal(lump.futureValue, 121000);

  const sip = calculateSipFV(10000, 0, 1);
  assert.equal(sip.futureValue, 120000);
});

test("Rejects zero total portfolio or negative investment", () => {
  assert.equal(calculatePortfolioAllocation([{ name: "A", category: "Equity", amount: -10, expectedReturnPct: 10 }]).valid, false);
  assert.equal(calculatePortfolioAllocation([{ name: "A", category: "Equity", amount: 0, expectedReturnPct: 10 }]).valid, false);
});
