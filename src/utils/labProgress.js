import { apiRequest, hasAuthToken } from "../services/apiClient.js";

const LAB_PROGRESS_KEY = "bcom_career_lab_progress_v1";

function safeParse(raw) {
  try {
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function loadAllLabProgress() {
  try {
    return safeParse(localStorage.getItem(LAB_PROGRESS_KEY));
  } catch {
    return {};
  }
}

export function getLabProgress(labId) {
  const all = loadAllLabProgress();
  const entry = all[labId];
  if (!entry || typeof entry !== "object") {
    return {
      labId,
      byDifficulty: {},
      history: []
    };
  }
  return {
    labId,
    byDifficulty: entry.byDifficulty && typeof entry.byDifficulty === "object" ? entry.byDifficulty : {},
    history: Array.isArray(entry.history) ? entry.history : []
  };
}

export function getDifficultyStats(labId, difficulty) {
  const prog = getLabProgress(labId);
  const key = String(difficulty || "easy").toLowerCase();
  return prog.byDifficulty[key] || null;
}

export function saveLabAttempt({
  labId,
  labName,
  difficulty,
  score,
  accuracy,
  completionPct = 100,
  hintsUsed = 0,
  timeTakenSec = 0
}) {
  const key = String(difficulty || "easy").toLowerCase();
  const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const cleanAcc = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  const now = new Date().toISOString();

  const all = loadAllLabProgress();
  const existing = getLabProgress(labId);
  const prevDiff = existing.byDifficulty[key];

  const updatedDiff = {
    labId,
    labName,
    difficulty: key,
    latestScore: cleanScore,
    bestScore: prevDiff ? Math.max(Number(prevDiff.bestScore) || 0, cleanScore) : cleanScore,
    completionPct: Math.max(prevDiff?.completionPct || 0, Math.round(completionPct)),
    accuracy: cleanAcc,
    attempts: (prevDiff?.attempts || 0) + 1,
    hintsUsed: Math.max(0, Math.floor(Number(hintsUsed) || 0)),
    timeTakenSec: Math.max(0, Math.round(Number(timeTakenSec) || 0)),
    completedAt: now
  };

  const attemptRecord = {
    difficulty: key,
    score: cleanScore,
    accuracy: cleanAcc,
    hintsUsed: updatedDiff.hintsUsed,
    timeTakenSec: updatedDiff.timeTakenSec,
    completedAt: now
  };

  all[labId] = {
    labId,
    labName,
    byDifficulty: {
      ...existing.byDifficulty,
      [key]: updatedDiff
    },
    history: [attemptRecord, ...existing.history].slice(0, 25)
  };

  try {
    localStorage.setItem(LAB_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }

  if (hasAuthToken()) {
    apiRequest(`/api/student/labs/${encodeURIComponent(labId)}/attempts`, {
      method: "POST",
      body: {
        labName,
        difficulty: key,
        score: cleanScore,
        accuracy: cleanAcc,
        completionPct: updatedDiff.completionPct,
        hintsUsed: updatedDiff.hintsUsed,
        timeTakenSec: updatedDiff.timeTakenSec,
        completedAt: now
      }
    }).catch(() => {});
  }

  return all[labId];
}

export function resetLabProgress(labId) {
  const all = loadAllLabProgress();
  delete all[labId];
  try {
    localStorage.setItem(LAB_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Ignore
  }
  if (hasAuthToken()) {
    apiRequest(`/api/student/labs/${encodeURIComponent(labId)}`, { method: "DELETE" }).catch(() => {});
  }
}

export function resetAllLabProgress() {
  try {
    localStorage.removeItem(LAB_PROGRESS_KEY);
  } catch {
    // Ignore
  }
  if (hasAuthToken()) {
    apiRequest("/api/student/labs", { method: "DELETE" }).catch(() => {});
  }
}
