import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAuditResponse } from "../utils/auditValidation.js";

const SAMPLE_CASE = {
  id: "AUD-01",
  expectedStatus: "Incorrect",
  errorCategory: "Capital expenditure recorded as revenue expenditure",
  affectedAccount: "Motor Vehicles A/c",
  treatmentKeywords: ["reclassify", "fixed asset", "capital", "motor"]
};

test("auditValidation rejects missing status or error category", () => {
  const noStatus = evaluateAuditResponse(SAMPLE_CASE, {
    status: "",
    category: "Omission of transaction"
  });
  assert.equal(noStatus.valid, false);
  assert.match(noStatus.error, /Select whether/);

  const noCat = evaluateAuditResponse(SAMPLE_CASE, {
    status: "Incorrect",
    category: ""
  });
  assert.equal(noCat.valid, false);
  assert.match(noCat.error, /Select an audit issue category/);
});

test("auditValidation scores full match at ratio 1 and supports partial credit", () => {
  const full = evaluateAuditResponse(SAMPLE_CASE, {
    status: "Incorrect",
    category: "Capital expenditure recorded as revenue expenditure",
    affectedAccount: "Motor Vehicles A/c",
    correctedTreatment: "Reclassify as Motor Vehicles fixed asset and capitalize."
  });
  assert.equal(full.valid, true);
  assert.equal(full.isFullyCorrect, true);
  assert.equal(full.scoreRatio, 1);

  const partial = evaluateAuditResponse(SAMPLE_CASE, {
    status: "Incorrect",
    category: "Wrong ledger account",
    affectedAccount: "Repairs A/c",
    correctedTreatment: "Ignore"
  });
  assert.equal(partial.valid, true);
  assert.equal(partial.isFullyCorrect, false);
  assert.equal(partial.scoreRatio, 1.5 / 4);
});
