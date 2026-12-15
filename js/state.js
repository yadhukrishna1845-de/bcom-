(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  const STORAGE_KEY = "commercia_bcom_student_v1";

  const DEFAULT_STATE = {
    profile: {
      name: "Aarav Sharma",
      semester: "B.Com (Hons.) — Semester V",
      college: "Department of Commerce",
      targetGoal: "Campus Placement + Professional Readiness"
    },
    savedRoleIds: ["fin-analyst", "bus-analyst"],
    completedLabs: {
      // moduleId: { deptId, title, score, maxScore, attempts, completedAt }
    },
    assessment: {
      completed: false,
      answers: {},
      topDeptId: null,
      roleScores: {},
      completedAt: null
    }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredCloneCompat(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredCloneCompat(DEFAULT_STATE),
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        savedRoleIds: Array.isArray(parsed.savedRoleIds) ? parsed.savedRoleIds : [],
        completedLabs: parsed.completedLabs || {},
        assessment: { ...DEFAULT_STATE.assessment, ...(parsed.assessment || {}) }
      };
    } catch (_err) {
      return structuredCloneCompat(DEFAULT_STATE);
    }
  }

  function structuredCloneCompat(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let state = loadState();
  const listeners = new Set();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota errors in restricted environments
    }
    listeners.forEach((fn) => fn(state));
  }

  const StateStore = {
    getState() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    updateProfile(partial) {
      state.profile = { ...state.profile, ...partial };
      save();
    },
    toggleSavedRole(roleId) {
      const exists = state.savedRoleIds.includes(roleId);
      if (exists) {
        state.savedRoleIds = state.savedRoleIds.filter((id) => id !== roleId);
      } else {
        state.savedRoleIds = [...state.savedRoleIds, roleId];
      }
      save();
      return !exists;
    },
    isRoleSaved(roleId) {
      return state.savedRoleIds.includes(roleId);
    },
    recordLabResult(moduleId, deptId, title, score, maxScore) {
      const prev = state.completedLabs[moduleId];
      const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
      const bestPct = prev ? Math.max(prev.pct || 0, pct) : pct;
      state.completedLabs[moduleId] = {
        moduleId,
        deptId,
        title,
        score,
        maxScore,
        pct: bestPct,
        lastPct: pct,
        attempts: (prev ? prev.attempts : 0) + 1,
        completedAt: new Date().toISOString()
      };
      save();
      return state.completedLabs[moduleId];
    },
    saveAssessment(answers, topDeptId, roleScores) {
      state.assessment = {
        completed: true,
        answers,
        topDeptId,
        roleScores,
        completedAt: new Date().toISOString()
      };
      save();
    },
    resetProgress() {
      state = structuredCloneCompat(DEFAULT_STATE);
      state.savedRoleIds = [];
      save();
    },
    getXP() {
      const labXP = Object.values(state.completedLabs).reduce((sum, item) => sum + Math.round((item.pct || 0) * 1.2) + 30, 0);
      const quizXP = state.assessment.completed ? 100 : 0;
      const savedXP = state.savedRoleIds.length * 10;
      return labXP + quizXP + savedXP;
    },
    getDeptProgress(deptId) {
      const modules = (window.BComApp.LAB_MODULES || []).filter((m) => m.deptId === deptId);
      if (!modules.length) return { done: 0, total: 0, avgPct: 0 };
      const completed = modules.filter((m) => state.completedLabs[m.id]);
      const avgPct = completed.length
        ? Math.round(completed.reduce((s, m) => s + (state.completedLabs[m.id].pct || 0), 0) / completed.length)
        : 0;
      return { done: completed.length, total: modules.length, avgPct };
    }
  };

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  window.BComApp.escapeHtml = escapeHtml;
  window.BComApp.State = StateStore;
})();
