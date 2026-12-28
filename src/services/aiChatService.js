import { getAuthToken } from "./apiClient.js";

const LOCAL_FALLBACK_API = "http://localhost:5000";

export function normalizeBaseUrl(rawUrl) {
  return String(rawUrl ?? "").trim().replace(/\/+$/, "");
}

export function getApiBaseUrl() {
  const configured = import.meta?.env?.VITE_API_BASE_URL;
  if (configured && String(configured).trim()) {
    return normalizeBaseUrl(configured);
  }

  // In Vite dev server, use same-origin relative path so vite.config.js proxy forwards /api -> :5000 without CORS issues.
  if (import.meta?.env?.DEV) {
    return "";
  }

  if (typeof window !== "undefined" && window.location) {
    const host = window.location.hostname;
    const isLocalHost = host === "localhost" || host === "127.0.0.1";
    // When running `vite preview` locally without a proxy, fall back to local Express port 5000.
    // When hosted on any public domain, use same-origin /api unless VITE_API_BASE_URL is set.
    return isLocalHost ? LOCAL_FALLBACK_API : "";
  }

  return LOCAL_FALLBACK_API;
}

export function resolveSantaEndpoint(context = {}, baseUrl) {
  const resolvedBase = baseUrl !== undefined ? normalizeBaseUrl(baseUrl) : getApiBaseUrl();
  const route = String(context?.route || context?.page || "");
  const isLabRoute = context?.pageType === "lab" || route === "/labs" || route.startsWith("/labs/");
  return `${resolvedBase}${isLabRoute ? "/api/labs/chat" : "/api/santa-ai"}`;
}

export async function checkSantaHealth({ baseUrl } = {}) {
  const resolvedBase = baseUrl !== undefined ? normalizeBaseUrl(baseUrl) : getApiBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(`${resolvedBase}/api/health`, {
      method: "GET",
      signal: controller.signal
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    if (!res.ok || !payload?.success) {
      return {
        reachable: false,
        geminiConfigured: false,
        status: "unreachable",
        reason: `Health check returned HTTP ${res.status}.`
      };
    }
    const aiConfigured = Boolean(payload.aiConfigured ?? payload.geminiConfigured);
    const aiProvider = payload.aiProvider || (aiConfigured ? "gemini" : "none");
    const aiModel = payload.aiModel || payload.geminiModel || "gemini-2.5-flash";
    return {
      reachable: true,
      aiConfigured,
      aiProvider,
      aiModel,
      geminiConfigured: Boolean(payload.geminiConfigured),
      geminiModel: payload.geminiModel || "gemini-2.5-flash",
      status: aiConfigured ? "live" : "key-missing",
      reason: aiConfigured
        ? `Connected to live ${aiProvider === "openai" ? "OpenAI-compatible" : "Gemini"} backend (${aiModel}).`
        : "Backend is running, but neither OPENAI_API_KEY nor GEMINI_API_KEY is configured in server/.env or Vercel."
    };
  } catch (err) {
    return {
      reachable: false,
      geminiConfigured: false,
      status: "unreachable",
      reason:
        err?.name === "AbortError"
          ? "Health check timed out."
          : "Express backend unreachable (expected on http://localhost:5000)."
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function sendSantaChatMessage({ message, sessionId, history = [], context = {}, baseUrl }) {
  const endpoint = resolveSantaEndpoint(context, baseUrl);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 28000);

  const normalizedContext = {
    ...context,
    route: context?.route || context?.page || "/"
  };

  try {
    const token = getAuthToken();
    const headers = {
      "Content-Type": "application/json"
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message,
        sessionId,
        history,
        context: normalizedContext
      }),
      signal: controller.signal
    });

    const contentType = response.headers?.get?.("content-type") || "";
    let payload = null;
    if (contentType.includes("application/json") || !contentType) {
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
    }

    if (response.ok && !payload) {
      return {
        ok: false,
        status: response.status,
        code: "INVALID_RESPONSE",
        endpoint,
        errorMessage:
          "Received a non-JSON response (SPA HTML fallback). Ensure Vite /api proxy forwards to the Express backend on port 5000."
      };
    }

    if (!response.ok || !payload?.success) {
      const code =
        payload?.error?.code ||
        (!payload && response.status >= 500 ? "API_UNAVAILABLE" : "HTTP_ERROR");
      const serverMsg = payload?.error?.message;

      if (response.status === 400) {
        return {
          ok: false,
          status: 400,
          code,
          endpoint,
          errorMessage: serverMsg || "Invalid request payload (HTTP 400). Please check your message and retry."
        };
      }
      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          status: response.status,
          code: code || "AUTH_ERROR",
          endpoint,
          errorMessage:
            serverMsg ||
            `Request rejected (HTTP ${response.status}). Check GEMINI_API_KEY in server/.env and CORS CLIENT_ORIGIN.`
        };
      }
      if (response.status === 429) {
        return {
          ok: false,
          status: 429,
          code,
          endpoint,
          errorMessage:
            serverMsg ||
            "Rate limit reached (HTTP 429). Please wait a moment and try again."
        };
      }
      if (response.status === 503) {
        return {
          ok: false,
          status: 503,
          code,
          endpoint,
          errorMessage:
            serverMsg ||
            "SANTA AI backend is unavailable (HTTP 503) — GEMINI_API_KEY is missing or still set to placeholder in server/.env."
        };
      }
      if (response.status === 504) {
        return {
          ok: false,
          status: 504,
          code,
          endpoint,
          errorMessage: serverMsg || "Upstream Gemini request timed out (HTTP 504). Please retry."
        };
      }
      return {
        ok: false,
        status: response.status,
        code,
        endpoint,
        errorMessage:
          serverMsg ||
          `SANTA AI request failed (HTTP ${response.status}${code ? ` • ${code}` : ""}). Check backend logs and retry.`
      };
    }

    return {
      ok: true,
      reply: payload.reply,
      sessionId: payload.sessionId,
      remainingRequests: payload.usage?.remainingRequests ?? null,
      metadata: payload.metadata ?? null,
      disclaimer: payload.disclaimer,
      endpoint
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return {
        ok: false,
        status: 0,
        code: "TIMEOUT",
        endpoint,
        errorMessage: "Request timed out after 28s waiting for the live Gemini backend. Please retry."
      };
    }
    return {
      ok: false,
      status: 0,
      code: "NETWORK_ERROR",
      endpoint,
      errorMessage:
        "Unable to reach the Express backend (server stopped, wrong VITE_API_BASE_URL, or CORS blocked). Start `npm run dev:server` (port 5000) and click Retry."
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
