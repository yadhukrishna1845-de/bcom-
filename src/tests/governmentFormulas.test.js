import test from "node:test";
import assert from "node:assert/strict";
import { getRemainingSeconds, gradeExamAttempt } from "../utils/examEngine.js";
import { buildExamAnalytics } from "../utils/examAnalytics.js";
import { evaluateGovernmentAuditDraft, calculatePsuVariance, reconcileCommercialTaxCase } from "../utils/govFinanceFormulas.js";

test("examEngine computes remaining seconds from authoritative deadline and enforces positive/negative marking", () => {
  assert.equal(getRemainingSeconds(100000, 70000), 30);
  assert.equal(getRemainingSeconds(50000, 70000), 0);

  const cfg = { positiveMarks: 2, negativeMarks: 0.5, unattemptedMarks: 0 };
  const qs = [
    { id: "q1", subject: "Quantitative Aptitude", topic: "Pct", difficulty: "easy", correctIndex: 0 },
    { id: "q2", subject: "Reasoning", topic: "Series", difficulty: "medium", correctIndex: 1 },
    { id: "q3", subject: "English", topic: "Grammar", difficulty: "hard", correctIndex: 2 }
  ];
  const res = gradeExamAttempt({ examConfig: cfg, questions: qs, answers: { q1: 0, q2: 3 } });
  assert.equal(res.valid, true);
  assert.equal(res.correctCount, 1);
  assert.equal(res.incorrectCount, 1);
  assert.equal(res.unattemptedCount, 1);
  assert.equal(res.netScore, 1.5);

  const dup = gradeExamAttempt({ examConfig: cfg, questions: qs, answers: {}, attemptStatus: "submitted" });
  assert.equal(dup.valid, false);

  const analytics = buildExamAnalytics(res);
  assert.equal(analytics.subjectChart.length, 3);
  assert.ok(analytics.weakTopics.includes("Series"));
});

import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const govAuditData = require("../data/governmentAuditCases.json");

test("govFinanceFormulas evaluates CAG 5-element report, PSU variances, and commercial tax gap", () => {
  for (const c of govAuditData.cases) {
    const mRes = evaluateGovernmentAuditDraft(c, c.modelAnswer);
    assert.equal(mRes.valid, true, `${c.id} invalid`);
    assert.equal(mRes.scorePct, 100, `${c.id} modelAnswer scored ${mRes.scorePct}%`);
  }
  const auditCase = {
    criteriaKeywords: ["budget"],
    conditionKeywords: ["excess"],
    causeKeywords: ["control"],
    effectKeywords: ["overrun"],
    recommendationKeywords: ["freeze"]
  };
  const evalRes = evaluateGovernmentAuditDraft(auditCase, {
    criteria: "Per budget rules",
    condition: "Actual excess spend",
    cause: "Weak commitment control",
    effect: "Cost overrun observed",
    recommendation: "Freeze Q4 spending"
  });
  assert.equal(evalRes.valid, true);
  assert.equal(evalRes.scorePct, 100);

  const psu = calculatePsuVariance([
    { line: "Revenue", nature: "revenue", budget: 1000, actual: 1100 },
    { line: "Fuel Cost", nature: "expense", budget: 500, actual: 550 }
  ]);
  assert.equal(psu.rows[0].status, "Favourable (F)");
  assert.equal(psu.rows[1].status, "Unfavourable (A)");
  assert.equal(psu.rows[1].variancePct, 10);

  const ctax = reconcileCommercialTaxCase({
    reportedSales: 100000,
    verifiedInvoicesSales: 150000,
    gstRatePct: 18,
    reportedITC: 20000,
    eligibleITC: 15000
  });
  assert.equal(ctax.outputTaxShortfall, 9000);
  assert.equal(ctax.itcExcessClaimed, 5000);
  assert.equal(ctax.totalTaxDiscrepancy, 14000);
});
