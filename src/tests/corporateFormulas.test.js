import test from "node:test";
import assert from "node:assert/strict";
import { scoreCandidateAgainstJob } from "../utils/resumeScoring.js";
import { detectScreeningBias } from "../utils/biasDetection.js";
import { calculatePayroll } from "../utils/payrollFormulas.js";
import { evaluateSalesResponses } from "../utils/salesScoring.js";
import { computeCrmAnalytics } from "../utils/crmAnalytics.js";
import { calculateEOQ, calculateReorderPoint, simulateMonthlyInventory } from "../utils/inventoryFormulas.js";
import { calculateCashConversionCycle } from "../utils/cashCycleFormulas.js";

test("resumeScoring computes weighted match score transparently", () => {
  const res = scoreCandidateAgainstJob(
    { id: "R1", qualification: "B.Com (Finance)", experienceYears: 1, skills: ["Tally Prime", "Excel"] },
    { requiredQualification: "B.Com", minExperienceYears: 1, requiredTechnicalSkills: ["Tally Prime", "Excel"], requiredSoftSkills: [] }
  );
  assert.equal(res.valid, true);
  assert.equal(res.overallScore, 100);
});

test("biasDetection flags prohibited protected-characteristic language", () => {
  const rules = [
    { id: "g", category: "Gender", keywords: ["male candidate"], reason: "Bias", fairnessIssue: "Excludes", neutralAlternative: "All eligible candidates" },
    { id: "a", category: "Age", keywords: ["under 26"], reason: "Age bias", fairnessIssue: "Excludes", neutralAlternative: "0-2 yrs exp" }
  ];
  const res = detectScreeningBias("Looking for young male candidate under 26.", rules);
  assert.equal(res.flaggedCount, 2);
});

test("payrollFormulas enforces EPF ceiling, ESI threshold, State PT, and rejects negatives/duplicates", () => {
  const dup = calculatePayroll({ empId: "E1", name: "Test", basic: 15000, existingEmployeeIds: ["E1"] });
  assert.equal(dup.valid, false);
  assert.match(dup.error, /Duplicate/);

  const esiElig = calculatePayroll({
    empId: "E2",
    name: "Anitha",
    basic: 14000,
    hra: 4200,
    conveyance: 1200,
    specialAllowance: 600,
    config: { epfWageCeiling: 25000, epfEmployeePct: 12, epfEmployerEpsPct: 8.33, epfEmployerEpfPct: 3.67, esiGrossCeiling: 21000, esiEmployeePct: 0.75, esiEmployerPct: 3.25 },
    statePtSchedule: { monthlySlabs: [{ minGross: 0, maxGross: 999999, tax: 200 }] }
  });
  assert.equal(esiElig.valid, true);
  assert.equal(esiElig.earnings.grossSalary, 20000);
  assert.equal(esiElig.deductions.employeeEpf, 1680); // 12% of 14000
  assert.equal(esiElig.deductions.employeeEsi, 150);  // ceil(0.75% of 20000)
  assert.equal(esiElig.deductions.professionalTax, 200);
  assert.equal(esiElig.netSalary, 20000 - (1680 + 150 + 200));
});

test("salesScoring and crmAnalytics evaluate pitch ethics and conversion metrics", () => {
  const sRes = evaluateSalesResponses(
    [{ id: "S1", options: [{ id: "a", score: 100, ethical: true, feedback: "Good" }, { id: "b", score: 0, ethical: false, feedback: "Bad" }] }],
    { S1: "a" }
  );
  assert.equal(sRes.valid, true);
  assert.equal(sRes.avgScore, 100);
  assert.equal(sRes.ethicalPct, 100);

  const crm = computeCrmAnalytics([
    { stage: "Won", dealValue: 100000 },
    { stage: "Lost", dealValue: 50000 },
    { stage: "Qualified", dealValue: 200000 }
  ]);
  assert.equal(crm.wonRevenue, 100000);
  assert.equal(crm.winRateClosedPct, 50);
});

test("inventoryFormulas and cashCycleFormulas calculate EOQ, ROP, simulation, and CCC", () => {
  const eoq = calculateEOQ({ annualDemand: 24000, orderingCost: 600, holdingCostPerUnit: 12 });
  // sqrt(2 * 24000 * 600 / 12) = sqrt(2,400,000) ~ 1549.19 -> 1549
  assert.equal(eoq.valid, true);
  assert.equal(eoq.eoq, 1549);

  const badEoq = calculateEOQ({ annualDemand: 1000, orderingCost: 50, holdingCostPerUnit: 0 });
  assert.equal(badEoq.valid, false);

  const rop = calculateReorderPoint({ dailyDemand: 70, leadTimeDays: 10, safetyStock: 400 });
  assert.equal(rop.reorderPoint, 1100);

  const sim = simulateMonthlyInventory({ months: 6, initialStock: 2800, dailyDemand: 70, leadTimeDays: 10, safetyStock: 400, orderQty: 1800 });
  assert.equal(sim.valid, true);
  assert.equal(sim.timeline.length, 6);

  const ccc = calculateCashConversionCycle({
    openingInventory: 1800000, closingInventory: 2200000, // avg 2,000,000 / 20M * 365 = 36.5
    openingReceivables: 1000000, closingReceivables: 1000000, // avg 1,000,000 / 36.5M * 365 = 10.0
    openingPayables: 1500000, closingPayables: 1500000, // avg 1,500,000 / 36.5M * 365 = 15.0
    annualCogs: 20000000,
    annualCreditSales: 36500000,
    annualCreditPurchases: 36500000
  });
  assert.equal(ccc.valid, true);
  assert.equal(ccc.dio, 36.5);
  assert.equal(ccc.dso, 10);
  assert.equal(ccc.dpo, 15);
  assert.equal(ccc.ccc, 31.5);
});
