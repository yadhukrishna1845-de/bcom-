import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { recordActivity } from "../services/dashboardStorage";
import {
  authApi,
  emitStorageSynced,
  getAuthToken,
  hasAuthToken,
  setAuthToken,
  studentApi
} from "../services/apiClient.js";

const STORAGE_KEY = "bcom_career_lab_state_v1";
const DASHBOARD_KEY = "bcom_portal_dashboard_v1";
const LAB_PROGRESS_KEY = "bcom_career_lab_progress_v1";
const EXAM_HISTORY_KEY = "bcom_mock_exam_history_v1";
const COMPANY_CASE_KEY = "bcom_company_case_progress_v1";

const DEFAULT_STATE = {
  theme: "light",
  savedRoleIds: [],
  labScores: {}
};

function loadInitialState() {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      theme: parsed?.theme === "dark" ? "dark" : "light",
      savedRoleIds: Array.isArray(parsed?.savedRoleIds) ? parsed.savedRoleIds : [],
      labScores: parsed?.labScores && typeof parsed.labScores === "object" ? parsed.labScores : {}
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeLocalJson(key, value) {
  if (typeof window === "undefined" || value === undefined) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [auth, setAuth] = useState(() => {
    const token = getAuthToken();
    return {
      user: null,
      token,
      isAuthenticated: Boolean(token),
      loading: Boolean(token)
    };
  });
  const [syncStatus, setSyncStatus] = useState(() => (hasAuthToken() ? "syncing" : "local"));

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", state.theme === "dark");
    }
    writeLocalJson(STORAGE_KEY, state);
  }, [state]);

  const applyServerState = useCallback((serverState) => {
    if (!serverState) return;

    const serverTheme = serverState.user?.preferences?.theme;
    setState((prev) => {
      const next = {
        theme: serverTheme === "dark" || serverTheme === "light" ? serverTheme : prev.theme,
        savedRoleIds: Array.isArray(serverState.savedRoleIds) ? serverState.savedRoleIds : [],
        labScores:
          serverState.labScores && typeof serverState.labScores === "object"
            ? serverState.labScores
            : {}
      };
      writeLocalJson(STORAGE_KEY, next);
      return next;
    });

    if (serverState.dashboardData) {
      writeLocalJson(DASHBOARD_KEY, serverState.dashboardData);
    }
    if (serverState.labProgress) {
      writeLocalJson(LAB_PROGRESS_KEY, serverState.labProgress);
    }
    if (Array.isArray(serverState.examHistory)) {
      writeLocalJson(EXAM_HISTORY_KEY, serverState.examHistory);
    }
    if (serverState.companyCaseProgress) {
      writeLocalJson(COMPANY_CASE_KEY, serverState.companyCaseProgress);
    }

    emitStorageSynced();
  }, []);

  const hydrateFromBackend = useCallback(async () => {
    if (!hasAuthToken()) {
      setAuth({ user: null, token: null, isAuthenticated: false, loading: false });
      setSyncStatus("local");
      return { ok: false, error: "Not authenticated" };
    }

    setSyncStatus("syncing");
    const res = await studentApi.getState();

    if (res.ok && res.data?.state) {
      applyServerState(res.data.state);
      setAuth({
        user: res.data.state.user || null,
        token: getAuthToken(),
        isAuthenticated: true,
        loading: false
      });
      setSyncStatus("synced");
      return { ok: true, state: res.data.state };
    }

    if (res.status === 401) {
      setAuthToken(null);
      setAuth({ user: null, token: null, isAuthenticated: false, loading: false });
      setSyncStatus("local");
    } else {
      setAuth((prev) => ({ ...prev, loading: false }));
      setSyncStatus("offline");
    }
    return { ok: false, error: res.error || "Sync failed" };
  }, [applyServerState]);

  useEffect(() => {
    if (hasAuthToken()) {
      hydrateFromBackend();
    }
  }, [hydrateFromBackend]);

  const login = useCallback(
    async ({ email, password }) => {
      const res = await authApi.login({ email, password });
      if (!res.ok || !res.data?.token) {
        const msg =
          typeof res.error === "string"
            ? res.error
            : res.error?.message || "Sign in failed.";
        return { ok: false, error: msg };
      }

      setAuthToken(res.data.token);
      setAuth({
        user: res.data.user,
        token: res.data.token,
        isAuthenticated: true,
        loading: false
      });
      await hydrateFromBackend();
      return { ok: true, user: res.data.user };
    },
    [hydrateFromBackend]
  );

  const register = useCallback(
    async ({ displayName, email, password, primaryTrack }) => {
      const res = await authApi.register({ displayName, email, password, primaryTrack });
      if (!res.ok || !res.data?.token) {
        const msg =
          typeof res.error === "string"
            ? res.error
            : res.error?.message || "Account creation failed.";
        return { ok: false, error: msg };
      }

      setAuthToken(res.data.token);
      setAuth({
        user: res.data.user,
        token: res.data.token,
        isAuthenticated: true,
        loading: false
      });
      await hydrateFromBackend();
      return { ok: true, user: res.data.user };
    },
    [hydrateFromBackend]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setAuth({ user: null, token: null, isAuthenticated: false, loading: false });
    setSyncStatus("local");
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(DASHBOARD_KEY);
        window.localStorage.removeItem(LAB_PROGRESS_KEY);
        window.localStorage.removeItem(EXAM_HISTORY_KEY);
        window.localStorage.removeItem(COMPANY_CASE_KEY);
      } catch {
        // ignore
      }
    }
    setState((prev) => ({
      theme: prev.theme,
      savedRoleIds: [],
      labScores: {}
    }));
    emitStorageSynced();
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const nextTheme = prev.theme === "dark" ? "light" : "dark";
      if (hasAuthToken()) {
        authApi.updateProfile({ preferences: { theme: nextTheme } }).catch(() => {});
      }
      return {
        ...prev,
        theme: nextTheme
      };
    });
  }, []);

  const toggleSaveRole = useCallback((roleId) => {
    if (!roleId) return;
    setState((prev) => {
      const exists = prev.savedRoleIds.includes(roleId);
      const nextSaved = exists
        ? prev.savedRoleIds.filter((id) => id !== roleId)
        : [...prev.savedRoleIds, roleId];

      recordActivity({
        type: "role",
        title: exists ? `Removed saved role: ${roleId}` : `Saved career role: ${roleId}`,
        meta: exists ? "Unsaved" : "Saved"
      });

      if (hasAuthToken()) {
        studentApi
          .toggleSavedRole(roleId)
          .then((res) => {
            if (res.ok && Array.isArray(res.data?.savedRoleIds)) {
              setState((curr) => ({ ...curr, savedRoleIds: res.data.savedRoleIds }));
            }
          })
          .catch(() => {});
      }

      return {
        ...prev,
        savedRoleIds: nextSaved
      };
    });
  }, []);

  const recordLabScore = useCallback((labId, score) => {
    if (!labId || typeof score !== "number") return;
    setState((prev) => ({
      ...prev,
      labScores: {
        ...prev.labScores,
        [labId]: Math.max(prev.labScores[labId] || 0, score)
      }
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      theme: prev.theme,
      savedRoleIds: [],
      labScores: {}
    }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        auth,
        syncStatus,
        login,
        register,
        logout,
        hydrateFromBackend,
        toggleTheme,
        toggleSaveRole,
        recordLabScore,
        resetProgress
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProvider");
  }
  return ctx;
}
