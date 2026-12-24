/**
 * Reload-safe browser persistence for active timed mock attempts & history.
 * Uses authoritative deadline timestamps rather than ticking counters so reloads remain drift-free.
 */

import { apiRequest, hasAuthToken } from "../services/apiClient.js";

const ACTIVE_ATTEMPT_KEY = "bcom_mock_exam_active_v1";
const EXAM_HISTORY_KEY = "bcom_mock_exam_history_v1";

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveActiveExamAttempt(attemptState) {
  try {
    localStorage.setItem(ACTIVE_ATTEMPT_KEY, JSON.stringify(attemptState));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveExamAttempt() {
  const data = safeRead(ACTIVE_ATTEMPT_KEY, null);
  if (!data || typeof data !== "object" || !data.attemptId || !data.examId) return null;
  return data;
}

export function clearActiveExamAttempt() {
  try {
    localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
  } catch {}
}

export function saveCompletedExamResult(record) {
  const prev = safeRead(EXAM_HISTORY_KEY, []);
  const list = Array.isArray(prev) ? prev : [];
  if (list.some((item) => item.attemptId === record.attemptId)) {
    return list;
  }
  const next = [record, ...list].slice(0, 30);
  try {
    localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(next));
  } catch {}
  if (hasAuthToken()) {
    apiRequest("/api/student/exams/attempts", { method: "POST", body: record }).catch(() => {});
  }
  return next;
}

export function loadExamHistory() {
  const list = safeRead(EXAM_HISTORY_KEY, []);
  return Array.isArray(list) ? list : [];
}
