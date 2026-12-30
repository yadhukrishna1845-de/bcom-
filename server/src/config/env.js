import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ENV_PATH = path.resolve(__dirname, "../../.env");
export const IS_VERCEL = Boolean(process.env.VERCEL);
const DEFAULT_DB_PATH = IS_VERCEL
  ? "/tmp/commercia.db"
  : path.resolve(__dirname, "../../data/commercia.db");

// Explicitly load server/.env regardless of process.cwd()
export const ENV_FILE_EXISTS = fs.existsSync(SERVER_ENV_PATH);
if (ENV_FILE_EXISTS) {
  dotenv.config({ path: SERVER_ENV_PATH });
} else {
  dotenv.config();
}

export function getEnvConfig(overrides = {}) {
  const cfg = {
    aiProvider: (overrides.aiProvider ?? process.env.AI_PROVIDER ?? "auto").trim().toLowerCase(),
    openaiApiKey: overrides.openaiApiKey ?? (process.env.OPENAI_API_KEY || "").trim(),
    openaiBaseUrl: (overrides.openaiBaseUrl ?? (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"))
      .trim()
      .replace(/\/+$/, ""),
    openaiModel: overrides.openaiModel ?? (process.env.OPENAI_MODEL || "gpt-4o-mini").trim(),
    openaiTimeoutMs: Number(overrides.openaiTimeoutMs ?? process.env.OPENAI_TIMEOUT_MS ?? 20000),
    geminiApiKey: overrides.geminiApiKey ?? (process.env.GEMINI_API_KEY || "").trim(),
    geminiModel: overrides.geminiModel ?? (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim(),
    port: Number(overrides.port ?? process.env.PORT ?? 5000),
    nodeEnv: overrides.nodeEnv ?? (process.env.NODE_ENV || (IS_VERCEL ? "production" : "development")).trim(),
    clientOrigin: overrides.clientOrigin ?? (process.env.CLIENT_ORIGIN || "http://localhost:5173").trim(),
    dbPath: overrides.dbPath ?? (process.env.DATABASE_PATH || DEFAULT_DB_PATH).trim(),
    supabaseUrl: overrides.supabaseUrl ?? (process.env.SUPABASE_URL || "").trim(),
    supabasePublishableKey:
      overrides.supabasePublishableKey ?? (process.env.SUPABASE_PUBLISHABLE_KEY || "").trim(),
    supabaseAnonKey: overrides.supabaseAnonKey ?? (process.env.SUPABASE_ANON_KEY || "").trim(),
    supabaseServiceRoleKey:
      overrides.supabaseServiceRoleKey ?? (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
    jwtSecret:
      overrides.jwtSecret ??
      (process.env.JWT_SECRET || "commercia-local-dev-secret-2026-change-in-production").trim(),
    jwtExpiresInSec: Number(overrides.jwtExpiresInSec ?? process.env.JWT_EXPIRES_SEC ?? 60 * 60 * 24 * 7),
    rateLimitWindowMs: Number(overrides.rateLimitWindowMs ?? process.env.RATE_LIMIT_WINDOW_MS ?? 60000),
    rateLimitMax: Number(overrides.rateLimitMax ?? process.env.RATE_LIMIT_MAX ?? 15),
    maxMessageLength: Number(overrides.maxMessageLength ?? process.env.MAX_MESSAGE_LENGTH ?? 4000),
    maxHistoryMessages: Number(overrides.maxHistoryMessages ?? process.env.MAX_HISTORY_MESSAGES ?? 12),
    geminiTimeoutMs: Number(overrides.geminiTimeoutMs ?? process.env.GEMINI_TIMEOUT_MS ?? 25000),
    isVercel: overrides.isVercel ?? IS_VERCEL
  };
  return cfg;
}

export function isOpenAiConfigured(cfg = getEnvConfig()) {
  return Boolean(cfg.openaiApiKey && cfg.openaiApiKey !== "your_openai_api_key");
}

export function isGeminiConfigured(cfg = getEnvConfig()) {
  return Boolean(cfg.geminiApiKey && cfg.geminiApiKey !== "your_gemini_api_key");
}

export function getAiProviderOrder(cfg = getEnvConfig()) {
  const pref = String(cfg.aiProvider || "auto").toLowerCase();
  const hasOpenAi = isOpenAiConfigured(cfg);
  const hasGemini = isGeminiConfigured(cfg);

  const geminiEntry = {
    provider: "gemini",
    model: cfg.geminiModel || "gemini-3.5-flash-lite",
    baseUrl: null,
    configured: true
  };
  const openAiEntry = {
    provider: "openai",
    model: cfg.openaiModel || "gpt-4o-mini",
    baseUrl: cfg.openaiBaseUrl || "https://api.openai.com/v1",
    configured: true
  };

  if (pref === "openai") {
    return hasOpenAi ? [openAiEntry] : [];
  }
  if (pref === "gemini") {
    return hasGemini ? [geminiEntry] : [];
  }
  // auto: Gemini is primary, with optional OpenAI-compatible fallback
  const order = [];
  if (hasGemini) order.push(geminiEntry);
  if (hasOpenAi) order.push(openAiEntry);
  return order;
}

export function getActiveAiProvider(cfg = getEnvConfig()) {
  const order = getAiProviderOrder(cfg);
  if (order.length > 0) {
    return order[0];
  }
  return {
    provider: "none",
    model: cfg.geminiModel || cfg.openaiModel || "gemini-3.5-flash-lite",
    baseUrl: null,
    configured: false
  };
}

export function validateStartupEnv(cfg = getEnvConfig()) {
  const errors = [];
  const hasOpenAi = isOpenAiConfigured(cfg);
  const hasGemini = isGeminiConfigured(cfg);

  if (!hasOpenAi && !hasGemini) {
    errors.push(
      "Neither GEMINI_API_KEY nor OPENAI_API_KEY is configured in environment."
    );
  }
  if (!cfg.geminiModel && hasGemini) {
    errors.push("GEMINI_MODEL must be specified (e.g., gemini-3.5-flash-lite).");
  }
  if (!cfg.openaiModel && hasOpenAi) {
    errors.push("OPENAI_MODEL must be specified (e.g., llama-3.3-70b-versatile or gpt-4o-mini).");
  }
  return {
    valid: errors.length === 0,
    errors
  };
}
