import practicalLabsData from "../data/commercePracticalLabs.json";
import {
  PRACTICAL_LABS_STORAGE_KEY,
  parseNumericAnswer,
  createInitialPracticalState,
  validateStepSubmission,
  sanitizePracticalState,
  loadPracticalState as loadPracticalStatePure,
  savePracticalState as savePracticalStatePure,
  resetPracticalState,
  getTierLabs,
  getTierStats,
  getLabStepStats,
  getLabStatus,
  isTierUnlocked,
  isStepUnlocked,
  updateDraftAnswer,
  updateLabNotes,
  submitLabStep as submitLabStepPure,
  filterPracticalLabs
} from "./practicalLabProgress";

export {
  PRACTICAL_LABS_STORAGE_KEY,
  parseNumericAnswer,
  createInitialPracticalState,
  validateStepSubmission,
  sanitizePracticalState,
  resetPracticalState,
  getTierLabs,
  getTierStats,
  getLabStepStats,
  getLabStatus,
  isTierUnlocked,
  isStepUnlocked,
  updateDraftAnswer,
  updateLabNotes,
  filterPracticalLabs
};

export function getPracticalLabsData() {
  return practicalLabsData;
}

export function loadPracticalState(storage) {
  return loadPracticalStatePure(practicalLabsData.labs, storage);
}

export function savePracticalState(state, storage) {
  return savePracticalStatePure(state, practicalLabsData.labs, storage);
}

export function submitLabStep(state, labId, stepId, rawAnswers) {
  return submitLabStepPure(state, practicalLabsData.labs, labId, stepId, rawAnswers);
}
