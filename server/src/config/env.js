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
    geminiApiKey: overrides.geminiApiKey ?? (process.env.GEMINI_API_KEY || "").trim(),
    geminiModel: overrides.geminiModel ?? (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
    port: Number(overrides.port ?? process.env.PORT ?? 5000),
    nodeEnv: overrides.nodeEnv ?? (process.env.NODE_ENV || (IS_VERCEL ? "production" : "development")).trim(),
    clientOrigin: overrides.clientOrigin ?? (process.env.CLIENT_ORIGIN || "http://localhost:5173").trim(),
    dbPath: overrides.dbPath ?? (process.env.DATABASE_PATH || DEFAULT_DB_PATH).trim(),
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

export function isGeminiConfigured(cfg = getEnvConfig()) {
  return Boolean(cfg.geminiApiKey && cfg.geminiApiKey !== "your_gemini_api_key");
}

export function validateStartupEnv(cfg = getEnvConfig()) {
  const errors = [];
  if (!isGeminiConfigured(cfg)) {
    errors.push("GEMINI_API_KEY is missing or still set to placeholder in server/.env.");
  }
  if (!cfg.geminiModel) {
    errors.push("GEMINI_MODEL must be specified (e.g., gemini-2.5-flash).");
  }
  return {
    valid: errors.length === 0,
    errors
  };
}
