export const PRACTICAL_LABS_STORAGE_KEY = "bcom_cufyugp_practical_labs_v2";

const memoryFallbackStore = new Map();

function normalizeToken(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses numeric user inputs gracefully: strips ₹, commas, spaces, %, x, and "lakhs"/"l" suffixes.
 */
export function parseNumericAnswer(raw) {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : NaN;
  }
  const cleaned = String(raw ?? "")
    .replace(/[₹,\s]/g, "")
    .replace(/(%|x|units?|hrs?|hours?|lakhs?)$/i, "")
    .replace(/−/g, "-")
    .trim();
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

export function createInitialPracticalState() {
  return {
    version: 2,
    verifiedSteps: {}, // { [labId]: { [stepId]: { passedAt, answers } } }
    verifiedCompletions: {}, // { [labId]: { completedAt, totalSteps, passedSteps } }
    completedLabIds: [], // Derived strictly from verifiedCompletions
    draftAnswers: {}, // { [labId]: { [stepId]: { [fieldName]: string } } }
    notes: {}, // { [labId]: string }
    keysEarned: {
      intermediateKey: false,
      advancedKey: false
    },
    unlockedLevels: {
      beginner: true,
      intermediate: false,
      advanced: false
    },
    updatedAt: null
  };
}

export function getTierLabs(labs, tierId) {
  if (!Array.isArray(labs)) return [];
  return labs.filter((l) => l.tier === tierId);
}

/**
 * Re-validates a stored answer set against a step's field schema.
 * Prevents localStorage tampering from faking step verification!
 */
export function validateStepSubmission(lab, stepId, rawAnswers = {}) {
  if (!lab || !Array.isArray(lab.steps)) {
    return { valid: false, passed: false, fieldResults: {}, feedback: "Invalid lab definition." };
  }
  const step = lab.steps.find((s) => s.id === stepId);
  if (!step) {
    return { valid: false, passed: false, fieldResults: {}, feedback: "Step not found." };
  }

  const fields = Array.isArray(step.fields) ? step.fields : [];
  if (fields.length === 0) {
    return { valid: false, passed: false, fieldResults: {}, feedback: "Step has no exercises configured." };
  }

  const fieldResults = {};
  let allPassed = true;
  let hasEmpty = false;

  for (const field of fields) {
    const rawVal = rawAnswers?.[field.name];
    const strVal = rawVal === undefined || rawVal === null ? "" : String(rawVal).trim();

    if (!strVal) {
      allPassed = false;
      hasEmpty = true;
      fieldResults[field.name] = {
        correct: false,
        empty: true,
        message: "Required — please enter your answer."
      };
      continue;
    }

    if (field.type === "number") {
      const parsed = parseNumericAnswer(strVal);
      if (!Number.isFinite(parsed)) {
        allPassed = false;
        fieldResults[field.name] = {
          correct: false,
          empty: false,
          message: "Please enter a valid number."
        };
        continue;
      }
      const expected = Number(field.expected);
      const tolerance = Number.isFinite(Number(field.tolerance)) ? Number(field.tolerance) : 0.01;
      const diff = Math.abs(parsed - expected);
      if (diff <= tolerance) {
        fieldResults[field.name] = {
          correct: true,
          empty: false,
          message: "Correct!"
        };
      } else {
        allPassed = false;
        fieldResults[field.name] = {
          correct: false,
          empty: false,
          message:
            parsed > expected
              ? "Value is higher than expected — check your formula or deduction."
              : "Value is lower than expected — verify all additions/rates."
        };
      }
    } else if (field.type === "select") {
      const match = normalizeToken(strVal) === normalizeToken(field.expected);
      if (match) {
        fieldResults[field.name] = { correct: true, empty: false, message: "Correct!" };
      } else {
        allPassed = false;
        fieldResults[field.name] = {
          correct: false,
          empty: false,
          message: "Incorrect selection — review the hint and try again."
        };
      }
    } else {
      const requiredKeywords = Array.isArray(field.keywords) ? field.keywords : [field.expected];
      const norm = normalizeToken(strVal);
      const match = requiredKeywords.every((kw) => norm.includes(normalizeToken(kw)));
      if (match) {
        fieldResults[field.name] = { correct: true, empty: false, message: "Correct!" };
      } else {
        allPassed = false;
        fieldResults[field.name] = {
          correct: false,
          empty: false,
          message: "Answer is incomplete or incorrect — review the hint."
        };
      }
    }
  }

  return {
    valid: true,
    passed: allPassed,
    fieldResults,
    hint: step.hint || lab.hint || "",
    explanation: allPassed ? step.explanation || "All entries verified accurately." : "",
    feedback: allPassed
      ? `Step verified! ${step.explanation || ""}`.trim()
      : hasEmpty
      ? "Please complete all required input fields before checking your answer."
      : "One or more answers are incorrect. Review the highlighted fields and hint, then try again."
  };
}

/**
 * Strictly recomputes verified completions, keysEarned, and unlockedLevels from
 * validated step answers. Ignores any forged completedLabIds/keysEarned/unlockedLevels!
 */
export function sanitizePracticalState(raw, labs = []) {
  const base = createInitialPracticalState();
  if (!raw || typeof raw !== "object") return base;

  const labList = Array.isArray(labs) ? labs : [];
  const labMap = new Map(labList.map((l) => [l.id, l]));

  const verifiedSteps = {};
  const verifiedCompletions = {};

  if (raw.verifiedSteps && typeof raw.verifiedSteps === "object" && !Array.isArray(raw.verifiedSteps)) {
    for (const [labId, stepMap] of Object.entries(raw.verifiedSteps)) {
      const lab = labMap.get(labId);
      if (!stepMap || typeof stepMap !== "object" || Array.isArray(stepMap)) continue;
      if (!lab) continue; // Ignore unknown labs when validating strictly

      const cleanSteps = {};
      for (const step of lab.steps || []) {
        const record = stepMap[step.id];
        if (!record || typeof record !== "object") continue;
        // Re-verify stored answers mathematically so forged storage flags are rejected!
        const check = validateStepSubmission(lab, step.id, record.answers || {});
        if (check.passed) {
          cleanSteps[step.id] = {
            passedAt: typeof record.passedAt === "string" ? record.passedAt : new Date().toISOString(),
            answers: { ...(record.answers || {}) }
          };
        }
      }
      if (Object.keys(cleanSteps).length > 0) {
        verifiedSteps[labId] = cleanSteps;
      }
    }
  }

  // Build verifiedCompletions strictly tier-by-tier so locked tiers can NEVER be forged!
  const beginnerLabs = getTierLabs(labList, "beginner");
  const beginnerCompleted = [];
  for (const lab of beginnerLabs) {
    const reqSteps = lab.steps || [];
    const passedCount = reqSteps.filter((s) => verifiedSteps[lab.id]?.[s.id]).length;
    if (reqSteps.length > 0 && passedCount === reqSteps.length) {
      verifiedCompletions[lab.id] = {
        completedAt:
          typeof raw.verifiedCompletions?.[lab.id]?.completedAt === "string"
            ? raw.verifiedCompletions[lab.id].completedAt
            : new Date().toISOString(),
        totalSteps: reqSteps.length,
        passedSteps: passedCount
      };
      beginnerCompleted.push(lab.id);
    }
  }

  const intermediateKey =
    beginnerLabs.length > 0 && beginnerCompleted.length === beginnerLabs.length;
  const intermediateUnlocked = intermediateKey;

  const intermediateLabs = getTierLabs(labList, "intermediate");
  const intermediateCompleted = [];
  if (intermediateUnlocked) {
    for (const lab of intermediateLabs) {
      const reqSteps = lab.steps || [];
      const passedCount = reqSteps.filter((s) => verifiedSteps[lab.id]?.[s.id]).length;
      if (reqSteps.length > 0 && passedCount === reqSteps.length) {
        verifiedCompletions[lab.id] = {
          completedAt:
            typeof raw.verifiedCompletions?.[lab.id]?.completedAt === "string"
              ? raw.verifiedCompletions[lab.id].completedAt
              : new Date().toISOString(),
          totalSteps: reqSteps.length,
          passedSteps: passedCount
        };
        intermediateCompleted.push(lab.id);
      }
    }
  } else {
    // Strip any forged steps on locked intermediate labs
    for (const lab of intermediateLabs) {
      delete verifiedSteps[lab.id];
    }
  }

  const advancedKey =
    intermediateUnlocked &&
    intermediateLabs.length > 0 &&
    intermediateCompleted.length === intermediateLabs.length;
  const advancedUnlocked = advancedKey;

  const advancedLabs = getTierLabs(labList, "advanced");
  const advancedCompleted = [];
  if (advancedUnlocked) {
    for (const lab of advancedLabs) {
      const reqSteps = lab.steps || [];
      const passedCount = reqSteps.filter((s) => verifiedSteps[lab.id]?.[s.id]).length;
      if (reqSteps.length > 0 && passedCount === reqSteps.length) {
        verifiedCompletions[lab.id] = {
          completedAt:
            typeof raw.verifiedCompletions?.[lab.id]?.completedAt === "string"
              ? raw.verifiedCompletions[lab.id].completedAt
              : new Date().toISOString(),
          totalSteps: reqSteps.length,
          passedSteps: passedCount
        };
        advancedCompleted.push(lab.id);
      }
    }
  } else {
    for (const lab of advancedLabs) {
      delete verifiedSteps[lab.id];
    }
  }

  const draftAnswers = {};
  if (raw.draftAnswers && typeof raw.draftAnswers === "object" && !Array.isArray(raw.draftAnswers)) {
    for (const [labId, stepDrafts] of Object.entries(raw.draftAnswers)) {
      if (stepDrafts && typeof stepDrafts === "object" && !Array.isArray(stepDrafts)) {
        draftAnswers[labId] = {};
        for (const [sId, vals] of Object.entries(stepDrafts)) {
          if (vals && typeof vals === "object" && !Array.isArray(vals)) {
            draftAnswers[labId][sId] = { ...vals };
          }
        }
      }
    }
  }

  const notes = {};
  if (raw.notes && typeof raw.notes === "object" && !Array.isArray(raw.notes)) {
    for (const [labId, val] of Object.entries(raw.notes)) {
      if (typeof val === "string") {
        notes[labId] = val.slice(0, 6000);
      }
    }
  }

  return {
    version: 2,
    verifiedSteps,
    verifiedCompletions,
    completedLabIds: [
      ...beginnerCompleted,
      ...intermediateCompleted,
      ...advancedCompleted
    ],
    draftAnswers,
    notes,
    keysEarned: {
      intermediateKey,
      advancedKey
    },
    unlockedLevels: {
      beginner: true,
      intermediate: intermediateUnlocked,
      advanced: advancedUnlocked
    },
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null
  };
}

function getSafeStorage(storage) {
  if (storage) return storage;
  try {
    if (typeof globalThis !== "undefined" && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadPracticalState(labs = [], storage) {
  const store = getSafeStorage(storage);
  try {
    const raw = store
      ? store.getItem(PRACTICAL_LABS_STORAGE_KEY)
      : memoryFallbackStore.get(PRACTICAL_LABS_STORAGE_KEY);
    if (!raw) return createInitialPracticalState();
    return sanitizePracticalState(JSON.parse(raw), labs);
  } catch {
    return createInitialPracticalState();
  }
}

export function savePracticalState(state, labs = [], storage) {
  const sanitized = sanitizePracticalState(
    { ...state, updatedAt: new Date().toISOString() },
    labs
  );
  const serialized = JSON.stringify(sanitized);
  const store = getSafeStorage(storage);
  try {
    if (store) {
      store.setItem(PRACTICAL_LABS_STORAGE_KEY, serialized);
    } else {
      memoryFallbackStore.set(PRACTICAL_LABS_STORAGE_KEY, serialized);
    }
  } catch {
    memoryFallbackStore.set(PRACTICAL_LABS_STORAGE_KEY, serialized);
  }
  return sanitized;
}

export function resetPracticalState(storage) {
  const fresh = createInitialPracticalState();
  const store = getSafeStorage(storage);
  try {
    if (store) {
      store.removeItem(PRACTICAL_LABS_STORAGE_KEY);
    }
  } catch {
    // ignore storage removal errors
  }
  memoryFallbackStore.delete(PRACTICAL_LABS_STORAGE_KEY);
  return fresh;
}

export function isTierUnlocked(state, tierId) {
  if (tierId === "beginner") return true;
  if (tierId === "intermediate") return Boolean(state?.unlockedLevels?.intermediate);
  if (tierId === "advanced") return Boolean(state?.unlockedLevels?.advanced);
  return false;
}

export function getTierStats(labs, state, tierId) {
  const tierLabs = getTierLabs(labs, tierId);
  const completedSet = new Set(Object.keys(state?.verifiedCompletions || {}));
  const completed = tierLabs.filter((l) => completedSet.has(l.id)).length;
  const total = tierLabs.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    completed,
    total,
    pct,
    isComplete: total > 0 && completed === total
  };
}

export function getLabStepStats(lab, state) {
  const steps = Array.isArray(lab?.steps) ? lab.steps : [];
  const passedMap = state?.verifiedSteps?.[lab?.id] || {};
  const passed = steps.filter((s) => Boolean(passedMap[s.id])).length;
  const total = steps.length;
  return {
    passed,
    total,
    pct: total > 0 ? Math.round((passed / total) * 100) : 0,
    isComplete: total > 0 && passed === total
  };
}

/**
 * Returns one of: "Locked" | "Completed" | "In Progress" | "Available"
 */
export function getLabStatus(lab, state) {
  if (!lab || !isTierUnlocked(state, lab.tier)) return "Locked";
  const stepStats = getLabStepStats(lab, state);
  if (stepStats.isComplete && state?.verifiedCompletions?.[lab.id]) {
    return "Completed";
  }
  const hasDraft = Boolean(
    state?.draftAnswers?.[lab.id] &&
      Object.values(state.draftAnswers[lab.id]).some((stepObj) =>
        Object.values(stepObj || {}).some((v) => String(v || "").trim() !== "")
      )
  );
  if (stepStats.passed > 0 || hasDraft) return "In Progress";
  return "Available";
}

export function isStepUnlocked(lab, state, stepIndex) {
  if (!lab || !isTierUnlocked(state, lab.tier)) return false;
  if (stepIndex === 0) return true;
  const prevStep = lab.steps?.[stepIndex - 1];
  if (!prevStep) return false;
  return Boolean(state?.verifiedSteps?.[lab.id]?.[prevStep.id]);
}

export function updateDraftAnswer(state, labId, stepId, fieldName, value) {
  const existingLab = state?.draftAnswers?.[labId] || {};
  const existingStep = existingLab[stepId] || {};
  return {
    ...state,
    draftAnswers: {
      ...(state?.draftAnswers || {}),
      [labId]: {
        ...existingLab,
        [stepId]: {
          ...existingStep,
          [fieldName]: value
        }
      }
    }
  };
}

export function updateLabNotes(state, labId, text) {
  return {
    ...state,
    notes: {
      ...(state?.notes || {}),
      [labId]: String(text ?? "").slice(0, 6000)
    }
  };
}

/**
 * Strictly validates and submits a practical lab step.
 * Automatically marks the lab Completed when all steps pass, and automatically
 * awards keys & unlocks the next tier when all 6 labs in a tier are verified.
 */
export function submitLabStep(state, labs, labId, stepId, rawAnswers = {}) {
  const safeState = sanitizePracticalState(state, labs);
  const lab = (Array.isArray(labs) ? labs : []).find((l) => l.id === labId);
  if (!lab) {
    return {
      nextState: safeState,
      passed: false,
      reason: "LAB_NOT_FOUND",
      fieldResults: {},
      feedback: "Lab not found."
    };
  }
  if (!isTierUnlocked(safeState, lab.tier)) {
    return {
      nextState: safeState,
      passed: false,
      reason: "TIER_LOCKED",
      fieldResults: {},
      feedback: "This level is locked until all labs in the previous tier are completed."
    };
  }

  const stepIndex = (lab.steps || []).findIndex((s) => s.id === stepId);
  if (stepIndex === -1) {
    return {
      nextState: safeState,
      passed: false,
      reason: "STEP_NOT_FOUND",
      fieldResults: {},
      feedback: "Step not found."
    };
  }
  if (!isStepUnlocked(lab, safeState, stepIndex)) {
    return {
      nextState: safeState,
      passed: false,
      reason: "PRIOR_STEP_INCOMPLETE",
      fieldResults: {},
      feedback: "Complete and verify the previous step before attempting this step."
    };
  }

  const check = validateStepSubmission(lab, stepId, rawAnswers);

  // Persist user's attempted values in drafts so they can edit easily
  const draftState = {
    ...safeState,
    draftAnswers: {
      ...safeState.draftAnswers,
      [labId]: {
        ...(safeState.draftAnswers[labId] || {}),
        [stepId]: { ...rawAnswers }
      }
    }
  };

  if (!check.passed) {
    return {
      nextState: sanitizePracticalState(draftState, labs),
      passed: false,
      labCompleted: false,
      newlyUnlockedTier: null,
      fieldResults: check.fieldResults,
      hint: check.hint,
      feedback: check.feedback
    };
  }

  const wasCompleted = Boolean(safeState.verifiedCompletions[labId]);
  const prevUnlockedInt = safeState.unlockedLevels.intermediate;
  const prevUnlockedAdv = safeState.unlockedLevels.advanced;

  const updatedRaw = {
    ...draftState,
    verifiedSteps: {
      ...draftState.verifiedSteps,
      [labId]: {
        ...(draftState.verifiedSteps[labId] || {}),
        [stepId]: {
          passedAt: new Date().toISOString(),
          answers: { ...rawAnswers }
        }
      }
    },
    updatedAt: new Date().toISOString()
  };

  const nextState = sanitizePracticalState(updatedRaw, labs);
  const nowCompleted = Boolean(nextState.verifiedCompletions[labId]);

  let newlyUnlockedTier = null;
  if (!prevUnlockedInt && nextState.unlockedLevels.intermediate) {
    newlyUnlockedTier = "intermediate";
  } else if (!prevUnlockedAdv && nextState.unlockedLevels.advanced) {
    newlyUnlockedTier = "advanced";
  }

  return {
    nextState,
    passed: true,
    labCompleted: !wasCompleted && nowCompleted,
    newlyUnlockedTier,
    fieldResults: check.fieldResults,
    explanation: check.explanation,
    feedback: check.feedback
  };
}

export function filterPracticalLabs(labs, rawQuery) {
  if (!Array.isArray(labs)) return [];
  const q = normalizeToken(rawQuery);
  if (!q) return labs;
  return labs.filter((lab) => {
    const spaced = lab.code && lab.altCode ? `${lab.code} / ${lab.altCode}` : "";
    const compact = lab.code && lab.altCode ? `${lab.code}/${lab.altCode}` : "";
    const haystack = normalizeToken(
      [
        lab.code,
        lab.altCode,
        spaced,
        compact,
        lab.title,
        lab.summary,
        lab.tier,
        lab.deliverable,
        ...(lab.steps || []).map((s) => `${s.title || ""} ${s.prompt || ""}`)
      ]
        .filter(Boolean)
        .join(" ")
    );
    return haystack.includes(q);
  });
}
