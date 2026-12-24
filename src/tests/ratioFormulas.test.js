import test from "node:test";
import assert from "node:assert/strict";
import { computeFinancialRatios } from "../utils/ratioFormulas.js";

test("Computes standard liquidity, profitability, solvency, and efficiency ratios", () => {
  const res = computeFinancialRatios({
    currentAssets: 900,
    inventory: 300,
    currentLiabilities: 450,
    totalAssets: 1800,
    equity: 1050,
    longTermDebt: 300,
    revenue: 2000,
    cogs: 1200,
    grossProfit: 800,
    ebit: 340,
    netProfit: 210,
    interestExpense: 34
  });
  assert.equal(res.valid, true);
  const byId = Object.fromEntries(res.ratios.map((r) => [r.id, r]));
  assert.equal(byId.currentRatio.value, 2);
  assert.equal(byId.quickRatio.value, 1.33);
  assert.equal(byId.grossProfitMargin.value, 40);
  assert.equal(byId.netProfitMargin.value, 10.5);
  assert.equal(byId.roe.value, 20);
  assert.equal(byId.interestCoverage.value, 10);
});

test("Handles division by zero cleanly without NaN or Infinity", () => {
  const res = computeFinancialRatios({
    currentAssets: 500,
    inventory: 0,
    currentLiabilities: 0,
    totalAssets: 1000,
    equity: 800,
    longTermDebt: 0,
    revenue: 1200,
    cogs: 600,
    grossProfit: 600,
    ebit: 250,
    netProfit: 180,
    interestExpense: 0
  });
  const byId = Object.fromEntries(res.ratios.map((r) => [r.id, r]));
  assert.equal(byId.currentRatio.value, null);
  assert.ok(byId.currentRatio.error);
  assert.equal(byId.inventoryTurnover.value, null);
  assert.equal(byId.interestCoverage.value, null);
});
