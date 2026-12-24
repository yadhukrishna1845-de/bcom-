import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  PRACTICAL_LABS_STORAGE_KEY,
  createInitialPracticalState,
  filterPracticalLabs,
  getLabStatus,
  getLabStepStats,
  getTierLabs,
  getTierStats,
  isStepUnlocked,
  isTierUnlocked,
  loadPracticalState,
  parseNumericAnswer,
  resetPracticalState,
  sanitizePracticalState,
  savePracticalState,
  submitLabStep,
  updateDraftAnswer,
  updateLabNotes,
  validateStepSubmission
} from "../utils/practicalLabProgress.js";

const require = createRequire(import.meta.url);
const data = require("../data/commercePracticalLabs.json");
const existingLabs = require("../data/labs.json");

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

function getExpectedAnswers(step) {
  const obj = {};
  for (const field of step.fields) {
    obj[field.name] = String(field.expected);
  }
  return obj;
}

test("All 18 practical labs have valid schemas, interactive fields, hints, explanations, and self-consistent answers", () => {
  assert.equal(data.tiers.length, 3);
  assert.equal(data.labs.length, 18);

  const ids = data.labs.map((l) => l.id);
  assert.equal(new Set(ids).size, 18, "Duplicate lab IDs found");

  const portalLabIds = new Set(existingLabs.map((l) => l.id));
  assert.equal(getTierLabs(data.labs, "beginner").length, 6);
  assert.equal(getTierLabs(data.labs, "intermediate").length, 6);
  assert.equal(getTierLabs(data.labs, "advanced").length, 6);

  for (const lab of data.labs) {
    assert.ok(lab.code && lab.title && lab.summary);
    assert.ok(lab.semester >= 1 && lab.semester <= 8);
    assert.ok(lab.syllabusLink.startsWith("/syllabus?q="));
    if (lab.relatedPortalLabId) {
      assert.ok(portalLabIds.has(lab.relatedPortalLabId), `Missing portal lab ${lab.relatedPortalLabId}`);
    }
    assert.ok(Array.isArray(lab.steps) && lab.steps.length >= 4, `Lab ${lab.id} needs >= 4 interactive steps`);

    let numericFieldCount = 0;
    for (const step of lab.steps) {
      assert.ok(step.id && step.title && step.prompt && step.hint && step.explanation);
      assert.ok(Array.isArray(step.fields) && step.fields.length >= 1);
      numericFieldCount += step.fields.filter((f) => f.type === "number").length;

      // Every step's own expected values must validate cleanly
      const check = validateStepSubmission(lab, step.id, getExpectedAnswers(step));
      assert.equal(check.passed, true, `Step ${lab.id}.${step.id} expected answers failed self-validation!`);
    }
    // Ensure every single lab contains real quantitative/calculation exercises (not pure MCQs)
    assert.ok(numericFieldCount >= 2, `Lab ${lab.id} must include quantitative inputs`);
  }
});

test("parseNumericAnswer handles Indian commas, ₹ currency, %, x, and unicode minus", () => {
  assert.equal(parseNumericAnswer("₹1,80,000"), 180000);
  assert.equal(parseNumericAnswer("5,70,250"), 570250);
  assert.equal(parseNumericAnswer("11.4%"), 11.4);
  assert.equal(parseNumericAnswer("2.0x"), 2);
  assert.equal(parseNumericAnswer("−1,50,000"), -150000);
  assert.ok(Number.isNaN(parseNumericAnswer("")));
  assert.ok(Number.isNaN(parseNumericAnswer("not-a-number")));
});

test("Anti-bypass: blocks empty/wrong answers, step skipping, locked tiers, and tampered localStorage", () => {
  let state = createInitialPracticalState();
  const costSheetLab = data.labs.find((l) => l.id === "beg-order-cost-sheet");

  // 1. Initial statuses
  assert.equal(getLabStatus(costSheetLab, state), "Available");
  assert.equal(getLabStatus(data.labs.find((l) => l.id === "int-branch-indas1"), state), "Locked");
  assert.equal(getLabStatus(data.labs.find((l) => l.id === "adv-gst-itc"), state), "Locked");

  // 2. Empty submission fails
  const emptyRes = submitLabStep(state, data.labs, "beg-order-cost-sheet", "s1", {});
  assert.equal(emptyRes.passed, false);
  assert.equal(emptyRes.fieldResults.directMaterials.empty, true);

  // 3. Wrong numeric answer fails with diagnostic message & hint
  const wrongRes = submitLabStep(state, data.labs, "beg-order-cost-sheet", "s1", {
    directMaterials: "180000",
    directLabour: "120000",
    directExpenses: "20000",
    primeCost: "300000" // wrong!
  });
  assert.equal(wrongRes.passed, false);
  assert.equal(wrongRes.fieldResults.directMaterials.correct, true);
  assert.equal(wrongRes.fieldResults.primeCost.correct, false);
  assert.ok(wrongRes.hint.length > 0);
  state = wrongRes.nextState;
  assert.equal(getLabStatus(costSheetLab, state), "In Progress");

  // 4. Cannot skip Step 1 to attempt Step 2
  assert.equal(isStepUnlocked(costSheetLab, state, 1), false);
  const skipRes = submitLabStep(
    state,
    data.labs,
    "beg-order-cost-sheet",
    "s2",
    getExpectedAnswers(costSheetLab.steps[1])
  );
  assert.equal(skipRes.passed, false);
  assert.equal(skipRes.reason, "PRIOR_STEP_INCOMPLETE");

  // 5. Cannot submit locked Intermediate or Advanced labs
  const intLab = data.labs.find((l) => l.id === "int-branch-indas1");
  const lockedRes = submitLabStep(
    state,
    data.labs,
    "int-branch-indas1",
    "s1",
    getExpectedAnswers(intLab.steps[0])
  );
  assert.equal(lockedRes.passed, false);
  assert.equal(lockedRes.reason, "TIER_LOCKED");

  // 6. Writing scratch notes NEVER marks a lab completed
  const noted = updateLabNotes(state, "beg-mgmt-org", "Completed in my notebook!");
  assert.equal(getLabStatus(data.labs.find((l) => l.id === "beg-mgmt-org"), noted), "Available");

  // 7. Forged localStorage tampering is rejected and re-locked!
  const tampered = sanitizePracticalState(
    {
      completedLabIds: ["beg-mgmt-org", "beg-order-cost-sheet", "int-branch-indas1"],
      keysEarned: { intermediateKey: true, advancedKey: true },
      unlockedLevels: { beginner: false, intermediate: true, advanced: true },
      verifiedSteps: {
        "beg-mgmt-org": {
          s1: { passedAt: "2026-01-01", answers: { regionalHeads: "999", frontlineStaff: "999", avgPerStore: "999" } }
        },
        "int-branch-indas1": {
          s1: { passedAt: "2026-01-01", answers: getExpectedAnswers(intLab.steps[0]) }
        }
      }
    },
    data.labs
  );
  assert.deepEqual(tampered.completedLabIds, []);
  assert.equal(tampered.keysEarned.intermediateKey, false);
  assert.equal(tampered.keysEarned.advancedKey, false);
  assert.equal(tampered.unlockedLevels.beginner, true);
  assert.equal(tampered.unlockedLevels.intermediate, false);
  assert.equal(tampered.unlockedLevels.advanced, false);
  assert.equal(tampered.verifiedSteps["beg-mgmt-org"], undefined);
  assert.equal(tampered.verifiedSteps["int-branch-indas1"], undefined);
});

test("Full verified progression: Beginner (6/6) -> auto-unlock Intermediate (6/6) -> auto-unlock Advanced (6/6) + reload persistence", () => {
  const mockStorage = createMockStorage();
  let state = createInitialPracticalState();

  // Solve ALL 6 Beginner labs step by step
  const begLabs = getTierLabs(data.labs, "beginner");
  for (let i = 0; i < begLabs.length; i++) {
    const lab = begLabs[i];
    for (let sIdx = 0; sIdx < lab.steps.length; sIdx++) {
      const step = lab.steps[sIdx];
      const res = submitLabStep(state, data.labs, lab.id, step.id, getExpectedAnswers(step));
      assert.equal(res.passed, true, `Failed ${lab.id}.${step.id}`);
      state = res.nextState;

      if (i === begLabs.length - 1 && sIdx === lab.steps.length - 1) {
        assert.equal(res.labCompleted, true);
        assert.equal(res.newlyUnlockedTier, "intermediate");
      } else {
        assert.equal(res.newlyUnlockedTier, null);
      }
    }
    assert.equal(getLabStatus(lab, state), "Completed");
    assert.equal(getLabStepStats(lab, state).pct, 100);
  }

  assert.equal(state.keysEarned.intermediateKey, true);
  assert.equal(isTierUnlocked(state, "intermediate"), true);
  assert.equal(isTierUnlocked(state, "advanced"), false);

  // Persist & simulate reload after Beginner completion
  savePracticalState(state, data.labs, mockStorage);
  assert.ok(mockStorage.getItem(PRACTICAL_LABS_STORAGE_KEY));
  state = loadPracticalState(data.labs, mockStorage);
  assert.equal(getTierStats(data.labs, state, "beginner").completed, 6);
  assert.equal(isTierUnlocked(state, "intermediate"), true);
  assert.equal(isTierUnlocked(state, "advanced"), false);

  // Solve ALL 6 Intermediate labs -> auto-unlocks Advanced
  const intLabs = getTierLabs(data.labs, "intermediate");
  for (let i = 0; i < intLabs.length; i++) {
    const lab = intLabs[i];
    for (let sIdx = 0; sIdx < lab.steps.length; sIdx++) {
      const step = lab.steps[sIdx];
      const res = submitLabStep(state, data.labs, lab.id, step.id, getExpectedAnswers(step));
      assert.equal(res.passed, true, `Failed ${lab.id}.${step.id}`);
      state = res.nextState;
      if (i === intLabs.length - 1 && sIdx === lab.steps.length - 1) {
        assert.equal(res.newlyUnlockedTier, "advanced");
      }
    }
  }
  assert.equal(state.keysEarned.advancedKey, true);
  assert.equal(isTierUnlocked(state, "advanced"), true);

  // Solve ALL 6 Advanced labs -> 18/18 verified!
  for (const lab of getTierLabs(data.labs, "advanced")) {
    for (const step of lab.steps) {
      const res = submitLabStep(state, data.labs, lab.id, step.id, getExpectedAnswers(step));
      assert.equal(res.passed, true, `Failed ${lab.id}.${step.id}`);
      state = res.nextState;
    }
  }
  assert.equal(state.completedLabIds.length, 18);
  assert.equal(getTierStats(data.labs, state, "advanced").pct, 100);

  // Reload check at 18/18
  savePracticalState(state, data.labs, mockStorage);
  const reloadedFull = loadPracticalState(data.labs, mockStorage);
  assert.equal(reloadedFull.completedLabIds.length, 18);

  // Draft update & Reset check
  const withDraft = updateDraftAnswer(reloadedFull, "beg-mgmt-org", "s1", "regionalHeads", "2");
  assert.equal(withDraft.draftAnswers["beg-mgmt-org"].s1.regionalHeads, "2");

  const reset = resetPracticalState(mockStorage);
  assert.equal(reset.completedLabIds.length, 0);
  assert.equal(reset.unlockedLevels.intermediate, false);
  assert.equal(reset.unlockedLevels.advanced, false);
  assert.equal(mockStorage.getItem(PRACTICAL_LABS_STORAGE_KEY), null);
});

test("filterPracticalLabs supports slash aliases and empty state", () => {
  const hit = filterPracticalLabs(data.labs, "COM1CJ101 / COM1MN100");
  assert.equal(hit.length, 1);
  assert.equal(hit[0].id, "beg-mgmt-org");

  const hit2 = filterPracticalLabs(data.labs, "COM6CJ305/COM8MN321");
  assert.equal(hit2.length, 1);
  assert.equal(hit2[0].id, "adv-gst-itc");

  assert.deepEqual(filterPracticalLabs(data.labs, "NO_MATCH_999"), []);
});
