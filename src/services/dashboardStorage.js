/**
 * Central Browser LocalStorage Service for Student Dashboard Analytics.
 * Uses strict schema validation, safe fallbacks when storage is unavailable,
 * and cross-tab sync without duplicating Phase 3/4 lab progress stores.
 */

import { apiRequest, fireAndForgetAuthPost, hasAuthToken } from "./apiClient.js";

export const DASHBOARD_KEY = "bcom_portal_dashboard_v1";
const CURRENT_VERSION = 1;

const DEFAULT_DASHBOARD_STATE = {
  version: CURRENT_VERSION,
  profile: {
    displayName: "",
    createdAt: null
  },
  activities: [],
  careerFinderResult: null, // { completedAt, topRoles: [{id, matchPct}], topDepartments: [{id, matchPct}] }
  achievements: [], // [{ id, unlockedAt }]
  preferences: {
    selectedDateRange: "all", // "7d" | "30d" | "90d" | "all"
    selectedCategory: "all",
    showWelcomeMessage: true
  },
  lastActiveAt: null
};

let memoryFallbackState = null;

export function isStorageAvailable() {
  try {
    const t = "__bcom_test__";
    localStorage.setItem(t, "1");
    localStorage.removeItem(t);
    return true;
  } catch {
    return false;
  }
}

function migrateState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return structuredClone(DEFAULT_DASHBOARD_STATE);
  }
  return {
    version: CURRENT_VERSION,
    profile: {
      displayName: typeof raw.profile?.displayName === "string" ? raw.profile.displayName.slice(0, 60) : "",
      createdAt: raw.profile?.createdAt || null
    },
    activities: Array.isArray(raw.activities) ? raw.activities.slice(0, 150) : [],
    careerFinderResult:
      raw.careerFinderResult && typeof raw.careerFinderResult === "object"
        ? raw.careerFinderResult
        : null,
    achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
    preferences: {
      selectedDateRange: ["7d", "30d", "90d", "all"].includes(raw.preferences?.selectedDateRange)
        ? raw.preferences.selectedDateRange
        : "all",
      selectedCategory: typeof raw.preferences?.selectedCategory === "string" ? raw.preferences.selectedCategory : "all",
      showWelcomeMessage: raw.preferences?.showWelcomeMessage !== false
    },
    lastActiveAt: raw.lastActiveAt || null
  };
}

export function getDashboardData() {
  if (!isStorageAvailable()) {
    return memoryFallbackState || structuredClone(DEFAULT_DASHBOARD_STATE);
  }
  try {
    const raw = localStorage.getItem(DASHBOARD_KEY);
    if (!raw) return structuredClone(DEFAULT_DASHBOARD_STATE);
    return migrateState(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_DASHBOARD_STATE);
  }
}

export function saveDashboardData(nextData) {
  const normalized = migrateState(nextData);
  memoryFallbackState = normalized;
  if (!isStorageAvailable()) return normalized;
  try {
    localStorage.setItem(DASHBOARD_KEY, JSON.stringify(normalized));
  } catch {
    // Gracefully handle quota exceeded
  }
  return normalized;
}

export function updateStudentProfile({ displayName }) {
  const cur = getDashboardData();
  const clean = String(displayName || "").replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 50);
  if (hasAuthToken()) {
    apiRequest("/api/auth/profile", { method: "PATCH", body: { displayName: clean } }).catch(() => {});
  }
  return saveDashboardData({
    ...cur,
    profile: {
      displayName: clean,
      createdAt: cur.profile.createdAt || new Date().toISOString()
    }
  });
}

export function updateDashboardPreferences(prefs) {
  const cur = getDashboardData();
  const merged = {
    ...cur.preferences,
    ...prefs
  };
  if (hasAuthToken()) {
    apiRequest("/api/auth/profile", { method: "PATCH", body: { preferences: merged } }).catch(() => {});
  }
  return saveDashboardData({
    ...cur,
    preferences: merged
  });
}

export function recordActivity(activity) {
  if (!activity || !activity.title || !activity.type) return getDashboardData();
  const cur = getDashboardData();
  const now = activity.timestamp || new Date().toISOString();

  // Prevent exact back-to-back duplicate writes within 2 seconds for same entityId + type
  const prevTop = cur.activities[0];
  if (
    prevTop &&
    prevTop.type === activity.type &&
    prevTop.entityId === activity.entityId &&
    Math.abs(new Date(now).getTime() - new Date(prevTop.timestamp).getTime()) < 2000
  ) {
    return cur;
  }

  const entry = {
    id: activity.id || `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: String(activity.type),
    entityId: activity.entityId ? String(activity.entityId) : "",
    title: String(activity.title),
    category: String(activity.category || "General"),
    deptId: activity.deptId ? String(activity.deptId) : "",
    score:
      activity.score !== undefined && activity.score !== null && Number.isFinite(Number(activity.score))
        ? Math.max(0, Math.min(100, Math.round(Number(activity.score))))
        : null,
    status: String(activity.status || "Completed"),
    path: String(activity.path || "/dashboard"),
    timestamp: now
  };

  return saveDashboardData({
    ...cur,
    activities: [entry, ...cur.activities].slice(0, 120),
    lastActiveAt: now
  });
}

export function saveCareerFinderSummary(summary) {
  const cur = getDashboardData();
  if (hasAuthToken()) {
    fireAndForgetAuthPost("/api/student/career-finder", summary);
  }
  const next = saveDashboardData({
    ...cur,
    careerFinderResult: {
      ...summary,
      completedAt: new Date().toISOString()
    }
  });
  return next;
}

export function syncUnlockedAchievements(newlyUnlockedIds = []) {
  if (!Array.isArray(newlyUnlockedIds) || newlyUnlockedIds.length === 0) return [];
  const cur = getDashboardData();
  const existingMap = new Set(cur.achievements.map((a) => a.id));
  const now = new Date().toISOString();
  const added = [];
  for (const id of newlyUnlockedIds) {
    if (!existingMap.has(id)) {
      existingMap.add(id);
      added.push({ id, unlockedAt: now });
    }
  }
  if (added.length > 0) {
    if (hasAuthToken()) {
      fireAndForgetAuthPost("/api/student/achievements/sync", { ids: added.map((a) => a.id) });
    }
    saveDashboardData({
      ...cur,
      achievements: [...cur.achievements, ...added]
    });
  }
  return added;
}

/**
 * Resets ONLY dashboard analytics (profile name, preferences, dashboard activity feed, badge history).
 * Leaves Phase 3/4 lab scores and saved roles intact.
 */
export function resetDashboardAnalytics() {
  if (hasAuthToken()) {
    fireAndForgetAuthPost("/api/student/reset", { mode: "analytics" });
  }
  const blank = structuredClone(DEFAULT_DASHBOARD_STATE);
  memoryFallbackState = blank;
  if (isStorageAvailable()) {
    try {
      localStorage.setItem(DASHBOARD_KEY, JSON.stringify(blank));
    } catch {}
  }
  return blank;
}

/**
 * Full reset clearing Dashboard Analytics + Lab Progress + Exam History + Company Cases + Saved Roles/State.
 */
export function resetAllLearningProgress() {
  if (hasAuthToken()) {
    fireAndForgetAuthPost("/api/student/reset", { mode: "all" });
  }
  const blank = resetDashboardAnalytics();
  if (isStorageAvailable()) {
    [
      "bcom_career_lab_progress_v1",
      "bcom_career_lab_state_v1",
      "bcom_mock_exam_history_v1",
      "bcom_mock_exam_active_v1",
      "bcom_company_case_progress_v1"
    ].forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
  }
  return blank;
}
