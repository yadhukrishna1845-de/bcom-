const TOKEN_KEY = "commercia_auth_token_v1";
const LOCAL_FALLBACK_API = "http://localhost:5000";

export function resolveApiBase() {
  try {
    const configured = import.meta?.env?.VITE_API_BASE_URL;
    if (configured && String(configured).trim()) {
      return String(configured).trim().replace(/\/+$/, "");
    }
    if (import.meta?.env?.DEV) return "";
  } catch {
    // Non-Vite test context
  }
  if (typeof window !== "undefined" && window.location) {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return LOCAL_FALLBACK_API;
    }
    return "";
  }
  return LOCAL_FALLBACK_API;
}

export function getAuthToken() {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(TOKEN_KEY) || "" : "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  try {
    if (typeof localStorage === "undefined") return;
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function hasAuthToken() {
  return Boolean(getAuthToken());
}

export async function apiRequest(path, { method = "GET", body = null, auth = true } = {}) {
  if (typeof fetch !== "function") {
    return { ok: false, status: 0, error: { code: "NO_FETCH", message: "Fetch unavailable" } };
  }
  const url = `${resolveApiBase()}${path}`;
  const headers = { "Content-Type": "application/json" };
  const token = auth ? getAuthToken() : "";
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    if (!res.ok || !payload?.success) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error || { code: "HTTP_ERROR", message: `Request failed (${res.status})` }
      };
    }
    return { ok: true, status: res.status, data: payload };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: { code: "NETWORK_ERROR", message: err?.message || "Backend server unreachable." }
    };
  }
}

export function fireAndForgetAuthPost(path, body = {}) {
  if (!hasAuthToken() || typeof window === "undefined") return;
  apiRequest(path, { method: "POST", body }).catch(() => {});
}

export const authApi = {
  register: (payload) => apiRequest("/api/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) => apiRequest("/api/auth/login", { method: "POST", body: payload, auth: false }),
  me: () => apiRequest("/api/auth/me"),
  updateProfile: (payload) => apiRequest("/api/auth/profile", { method: "PATCH", body: payload })
};

export const catalogApi = {
  search: (q) => apiRequest(`/api/catalog/search?q=${encodeURIComponent(q)}`, { auth: false }),
  health: () => apiRequest("/api/health", { auth: false })
};

export const studentApi = {
  getState: () => apiRequest("/api/student/state"),
  toggleSavedRole: (roleId) => apiRequest(`/api/student/saved-roles/${encodeURIComponent(roleId)}/toggle`, { method: "POST" }),
  saveLabAttempt: (labId, payload) =>
    apiRequest(`/api/student/labs/${encodeURIComponent(labId)}/attempts`, { method: "POST", body: payload }),
  resetLab: (labId) => apiRequest(`/api/student/labs/${encodeURIComponent(labId)}`, { method: "DELETE" }),
  resetAllLabs: () => apiRequest("/api/student/labs", { method: "DELETE" }),
  saveExamAttempt: (record) => apiRequest("/api/student/exams/attempts", { method: "POST", body: record }),
  saveCompanyCase: (companyId, payload) =>
    apiRequest(`/api/student/companies/${encodeURIComponent(companyId)}/cases`, { method: "POST", body: payload }),
  saveCareerFinder: (payload) => apiRequest("/api/student/career-finder", { method: "POST", body: payload }),
  syncAchievements: (ids) => apiRequest("/api/student/achievements/sync", { method: "POST", body: { ids } }),
  recordActivity: (activity) => apiRequest("/api/student/activity", { method: "POST", body: activity }),
  reset: (mode) => apiRequest("/api/student/reset", { method: "POST", body: { mode } })
};

export function emitStorageSynced() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("commercia:storage-synced"));
  }
}
