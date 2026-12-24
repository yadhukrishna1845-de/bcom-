import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

import {
  validateJournalEntry,
  postToTLedgers,
  generateTrialBalance
} from "../utils/accountingFormulas.js";
import { computeFinancialRatios } from "../utils/ratioFormulas.js";
import {
  calculateEMI,
  calculateFOIR,
  calculateLTV,
  generateAmortizationSchedule,
  assessEducationalCreditRisk
} from "../utils/bankingFormulas.js";
import { calculateEOQ, calculateReorderPoint } from "../utils/inventoryFormulas.js";
import { calculateCashConversionCycle } from "../utils/cashCycleFormulas.js";
import { calculateCampaignMetrics } from "../utils/campaignFormulas.js";
import { calculatePayroll } from "../utils/payrollFormulas.js";
import { runThreeStatementModel } from "../utils/financialModelEngine.js";
import { computeCareerMatches, validateQuizAnswers } from "../utils/careerMatching.js";
import { escapeCsvCell, buildCsvString } from "../utils/csvExport.js";

const require = createRequire(import.meta.url);
const departments = require("../data/departments.json");
const roles = require("../data/roles.json");
const certifications = require("../data/certifications.json");
const quiz = require("../data/quiz.json");
const labs = require("../data/labs.json");
const companies = require("../data/companies.json");
const companyFinancials = require("../data/company-financials.json");
const companyQuestions = require("../data/company-questions.json");
const achievementDefs = require("../data/achievementDefinitions.json");
const mockExams = require("../data/mockExams.json");
const payrollRules = require("../data/payrollRules.json");

test("Phase 8 Formula Check A: Accounting Equation, Journal Dr=Cr & Trial Balance", () => {
  // Hand-checked Accounting Equation: Assets (150,000) = Liabilities (60,000) + Equity (90,000)
  const assets = 150000;
  const liabilities = 60000;
  const equity = 90000;
  assert.equal(assets - (liabilities + equity), 0);

  // Hand-checked Journal Entry: Started business with cash ₹50,000
  const entries = [
    {
      date: "2026-04-01",
      debitAccount: "Cash A/c",
      debitAmount: 50000,
      creditAccount: "Capital A/c",
      creditAmount: 50000,
      narration: "Business commenced with cash"
    }
  ];
  assert.equal(validateJournalEntry(entries[0]).valid, true);
  assert.equal(
    validateJournalEntry({
      debitAccount: "Cash A/c",
      debitAmount: 50000,
      creditAccount: "Capital A/c",
      creditAmount: 45000
    }).valid,
    false
  );

  const ledgers = postToTLedgers(entries);
  const tb = generateTrialBalance(ledgers);
  assert.equal(tb.totalDebit, 50000);
  assert.equal(tb.totalCredit, 50000);
  assert.equal(tb.balanced, true);
  assert.equal(tb.difference, 0);
});

test("Phase 8 Formula Check B: Financial Ratios match hand-checked examples & boundary guards", () => {
  const stmt = {
    currentAssets: 200000,
    inventory: 50000,
    prepaidExpenses: 10000,
    currentLiabilities: 100000,
    totalAssets: 500000,
    equity: 200000,
    longTermDebt: 300000,
    revenue: 500000,
    cogs: 300000,
    grossProfit: 200000,
    ebit: 100000,
    interestExpense: 25000,
    netProfit: 50000
  };
  const res = computeFinancialRatios(stmt);
  assert.equal(res.valid, true);
  const byId = Object.fromEntries(res.ratios.map((r) => [r.id, r]));

  assert.equal(byId.currentRatio.value, 2.0); // 200k / 100k = 2.00
  assert.equal(byId.quickRatio.value, 1.4); // (200k - 50k - 10k) / 100k = 1.40
  assert.equal(byId.debtToEquity.value, 1.5); // 300k / 200k = 1.50
  assert.equal(byId.netProfitMargin.value, 10); // (50k / 500k) * 100 = 10%
  assert.equal(byId.grossProfitMargin.value, 40); // (200k / 500k) * 100 = 40%
  assert.equal(byId.roa.value, 10); // (50k / 500k) * 100 = 10%
  assert.equal(byId.roe.value, 25); // (50k / 200k) * 100 = 25%
  assert.equal(byId.interestCoverage.value, 4); // 100k / 25k = 4.00
  assert.equal(byId.inventoryTurnover.value, 6); // 300k / 50k = 6.00
  assert.equal(byId.assetTurnover.value, 1); // 500k / 500k = 1.00

  // Boundary: Zero denominator yields null with clear error, never NaN/Infinity
  const zeroLiab = computeFinancialRatios({ ...stmt, currentLiabilities: 0, revenue: 0, inventory: 0 });
  const zById = Object.fromEntries(zeroLiab.ratios.map((r) => [r.id, r]));
  assert.equal(zById.currentRatio.value, null);
  assert.equal(zById.netProfitMargin.value, null);
  assert.equal(zById.inventoryTurnover.value, null);
  assert.ok(!Number.isNaN(zById.currentRatio.value));
});

test("Phase 8 Formula Check C: Banking EMI, FOIR, LTV, Schedule & Edge Cases", () => {
  // Hand-checked: P=100,000, r=12% p.a. (0.01/mo), n=12
  // EMI = 100000 * 0.01 * (1.01^12) / (1.01^12 - 1) = ₹8,884.88
  const emi = calculateEMI(100000, 12, 12);
  assert.equal(emi.valid, true);
  assert.equal(emi.emi, 8884.88);

  const foir = calculateFOIR(50000, 5000, emi.emi);
  assert.equal(foir.valid, true);
  // (5000 + 8884.88) / 50000 * 100 = 27.77%
  assert.equal(foir.foirPct, 27.77);

  const ltv = calculateLTV(400000, 500000);
  assert.equal(ltv.valid, true);
  assert.equal(ltv.ltvPct, 80);

  const sched = generateAmortizationSchedule(100000, 12, 12);
  assert.equal(sched.schedule.length, 12);
  assert.equal(sched.schedule[11].closingBalance, 0);

  // Edge cases: zero principal, negative tenure, fractional tenure, zero income
  assert.equal(calculateEMI(0, 10, 12).valid, false);
  assert.equal(calculateEMI(100000, 10, -5).valid, false);
  assert.equal(calculateEMI(100000, 10, 12.5).valid, false);
  assert.equal(calculateFOIR(0, 1000, 2000).valid, false);
  assert.equal(calculateLTV(100000, 0).valid, false);
  assert.equal(assessEducationalCreditRisk({ monthlyIncome: -100, loanAmount: 100000, annualRatePct: 9, tenureMonths: 12, propertyValue: 200000 }).valid, false);
});

test("Phase 8 Formula Check D: EOQ, Reorder Point, CCC, Campaign & Payroll hand-checked examples", () => {
  // EOQ: D=10000, S=200, H=4 -> sqrt(4,000,000 / 4) = 1000
  const eoq = calculateEOQ({ annualDemand: 10000, orderingCost: 200, holdingCostPerUnit: 4 });
  assert.equal(eoq.valid, true);
  assert.equal(eoq.eoq, 1000);
  assert.equal(calculateEOQ({ annualDemand: 0, orderingCost: 200, holdingCostPerUnit: 4 }).valid, false);
  assert.equal(calculateEOQ({ annualDemand: 10000, orderingCost: 200, holdingCostPerUnit: 0 }).valid, false);

  // Reorder point: dailyDemand=40 * leadTime=5 + safetyStock=100 = 300
  const rop = calculateReorderPoint({ dailyDemand: 40, leadTimeDays: 5, safetyStock: 100 });
  assert.equal(rop.valid, true);
  assert.equal(rop.reorderPoint, 300);

  // CCC: avgInv=45k/365k (DIO=45) + avgRec=30k/365k (DSO=30) - avgPay=25k/365k (DPO=25) = 50 days
  const ccc = calculateCashConversionCycle({
    closingInventory: 45000,
    closingReceivables: 30000,
    closingPayables: 25000,
    annualCogs: 365000,
    annualCreditSales: 365000,
    annualCreditPurchases: 365000
  });
  assert.equal(ccc.valid, true);
  assert.equal(ccc.dio, 45);
  assert.equal(ccc.dso, 30);
  assert.equal(ccc.dpo, 25);
  assert.equal(ccc.ccc, 50);

  // Campaign Metrics: budget=10000, imp=50000, clicks=1000, conv=50, aov=1000, cogs=400
  // CTR = 2%, ConvRate = 5%, CPC = ₹10, CPA = ₹200, Revenue = ₹50,000, ProductCost = ₹20,000, TotalCost = ₹30,000, NetProfit = ₹20,000
  // ROAS = 5.0x, ROI = (20000 / 30000) * 100 = 66.7%
  const camp = calculateCampaignMetrics({
    budget: 10000,
    impressions: 50000,
    clicks: 1000,
    conversions: 50,
    aov: 1000,
    productCostPerConversion: 400
  });
  assert.equal(camp.valid, true);
  assert.equal(camp.ctrPct, 2);
  assert.equal(camp.conversionRatePct, 5);
  assert.equal(camp.cpc, 10);
  assert.equal(camp.cpa, 200);
  assert.equal(camp.roas, 5);
  assert.equal(camp.roiPct, 66.7);

  // Boundary: 0 conversions, clicks > impressions
  const zeroConv = calculateCampaignMetrics({ budget: 1000, impressions: 1000, clicks: 100, conversions: 0, aov: 500 });
  assert.equal(zeroConv.valid, true);
  assert.equal(zeroConv.cpa, null);
  assert.equal(calculateCampaignMetrics({ budget: 1000, impressions: 100, clicks: 200, conversions: 0, aov: 500 }).valid, false);

  // Payroll statutory sample check using payrollRules.json
  const pay = calculatePayroll({
    empId: "EMP901",
    name: "Test Employee",
    basic: 12000,
    hra: 4000,
    da: 2000,
    conveyance: 1000,
    specialAllowance: 1000,
    config: payrollRules.configurations[0],
    statePtSchedule: payrollRules.stateProfessionalTax[0]
  });
  assert.equal(pay.valid, true);
  assert.equal(pay.earnings.grossSalary, 20000);
  assert.equal(pay.netSalary, pay.earnings.grossSalary - pay.deductions.totalDeductions);
});

test("Phase 8 Formula Check E: Three-Statement Model Balance Check = 0 & Career Matching consistency", () => {
  const model = runThreeStatementModel({
    yearsCount: 5,
    baseYearRevenue: 1000,
    openingBalanceSheet: {
      cash: 150,
      accountsReceivable: 100,
      inventory: 80,
      otherCurrentAssets: 20,
      ppeNet: 400,
      accountsPayable: 90,
      shortTermDebt: 50,
      longTermDebt: 200,
      shareCapital: 250,
      retainedEarnings: 160 // Assets = 750 = L(340) + E(410)
    },
    assumptions: {
      revenueGrowthPct: 12,
      cogsPctOfRevenue: 55,
      opexPctOfRevenue: 20,
      depreciationPctOfGrossPpe: 10,
      interestRatePct: 9,
      taxRatePct: 25,
      dividendPayoutPct: 20,
      capexPctOfRevenue: 8,
      arDays: 45,
      invDays: 40,
      apDays: 35,
      newDebtIssued: 20,
      annualDebtRepayment: 30
    }
  });
  assert.equal(model.valid, true);
  assert.equal(model.periods.length, 5);
  for (const p of model.periods) {
    assert.equal(Math.abs(p.balanceSheet.balanceDiff) <= 0.05, true);
  }
  assert.equal(
    runThreeStatementModel({ baseYearRevenue: 0, openingBalanceSheet: {}, assumptions: {} }).valid,
    false
  );

  // Career Matching Quiz: test complete answers + missing answers guard
  const fullAnswers = Object.fromEntries(quiz.map((q) => [q.id, q.options[0].id]));
  const matchRes = computeCareerMatches(quiz, fullAnswers, departments, roles, certifications);
  assert.equal(matchRes.topRoles.length, 3);
  assert.ok(matchRes.topRoles[0].matchPct >= matchRes.topRoles[1].matchPct);
  assert.ok(matchRes.topRoles[1].matchPct >= matchRes.topRoles[2].matchPct);

  const incomplete = { [quiz[0].id]: quiz[0].options[0].id };
  assert.equal(validateQuizAnswers(quiz, incomplete).valid, false);
  assert.throws(() => computeCareerMatches(quiz, incomplete, departments, roles, certifications));
});

test("Phase 8 Security & JSON Data Integrity: CSV formula sanitization & zero broken foreign keys", () => {
  // CSV Formula Injection checks
  assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(escapeCsvCell("+SUM(A1:A2)"), "'+SUM(A1:A2)");
  assert.equal(escapeCsvCell("@SUM(1,2)"), "\"'@SUM(1,2)\"");
  assert.equal(escapeCsvCell("\t=1+1"), "'\t=1+1");
  assert.equal(escapeCsvCell("-1+1"), "'-1+1");
  assert.equal(escapeCsvCell("-150.25"), "-150.25"); // legitimate negative numeric value stays intact
  const csvStr = buildCsvString(["Company", "Note"], [["Sample Co", "=1+1"]]);
  assert.ok(csvStr.includes("'=1+1"));

  // JSON Referential Integrity checks across all datasets
  const checkUniqueIds = (arr, label) => {
    const ids = arr.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `Duplicate IDs found in ${label}`);
  };
  checkUniqueIds(departments, "departments.json");
  checkUniqueIds(roles, "roles.json");
  checkUniqueIds(certifications, "certifications.json");
  checkUniqueIds(quiz, "quiz.json");
  checkUniqueIds(labs, "labs.json");
  checkUniqueIds(companies, "companies.json");
  checkUniqueIds(achievementDefs, "achievementDefinitions.json");
  checkUniqueIds(mockExams.exams, "mockExams.json");

  const deptIdSet = new Set(departments.map((d) => d.id));
  const roleIdSet = new Set(roles.map((r) => r.id));
  const labIdSet = new Set(labs.map((l) => l.id));
  const companyIdSet = new Set(companies.map((c) => c.id));

  assert.equal(companies.length, 26);
  assert.equal(labs.length, 19);
  assert.equal(quiz.length, 15);
  assert.equal(achievementDefs.length, 19);

  for (const r of roles) {
    assert.ok(deptIdSet.has(r.deptId), `Role ${r.id} references missing dept ${r.deptId}`);
  }
  for (const d of departments) {
    for (const rid of d.roleIds || []) {
      assert.ok(roleIdSet.has(rid), `Department ${d.id} references missing role ${rid}`);
    }
    for (const lid of d.labIds || []) {
      assert.ok(labIdSet.has(lid), `Department ${d.id} references missing lab ${lid}`);
    }
  }
  for (const c of companies) {
    assert.ok(companyFinancials[c.id], `Missing financial statements for ${c.id}`);
    assert.ok(Array.isArray(companyQuestions[c.id]) && companyQuestions[c.id].length >= 5, `Missing >=5 case questions for ${c.id}`);
  }
  for (const cid of Object.keys(companyFinancials)) {
    assert.ok(companyIdSet.has(cid), `Orphan financial entry ${cid}`);
  }
});
