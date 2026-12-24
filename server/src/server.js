import { ENV_FILE_EXISTS, SERVER_ENV_PATH, getEnvConfig, isGeminiConfigured, validateStartupEnv } from "./config/env.js";
import { createApp } from "./app.js";

const envConfig = getEnvConfig();
const geminiCheck = validateStartupEnv(envConfig);
const keyConfigured = isGeminiConfigured(envConfig);

console.log(`[COMMERCIA Server] Environment file: ${SERVER_ENV_PATH} (${ENV_FILE_EXISTS ? "loaded" : "not found"})`);
console.log(`[COMMERCIA Server] Gemini status: ${keyConfigured ? "configured" : "missing/placeholder"} (model: ${envConfig.geminiModel})`);
console.log(`[COMMERCIA Server] Allowed CORS origin(s): ${envConfig.clientOrigin}`);

if (!geminiCheck.valid) {
  console.warn("[COMMERCIA Server] Optional Gemini Notice:");
  for (const err of geminiCheck.errors) {
    console.warn(` - ${err}`);
  }
  console.warn("Full-stack APIs are running; /api/chat, /api/santa-ai, and /api/labs/chat will return HTTP 503 until GEMINI_API_KEY is configured in server/.env.");
}

const app = createApp();
app.listen(envConfig.port, "0.0.0.0", () => {
  console.log(`COMMERCIA Full-Stack API + SQLite listening on http://localhost:${envConfig.port} (db: ${envConfig.dbPath})`);
  console.log("SANTA AI endpoints: POST /api/chat | POST /api/santa-ai | POST /api/labs/chat | GET /api/health");
});
