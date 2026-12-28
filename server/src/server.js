import {
  ENV_FILE_EXISTS,
  SERVER_ENV_PATH,
  getActiveAiProvider,
  getEnvConfig,
  validateStartupEnv
} from "./config/env.js";
import { createApp } from "./app.js";

const envConfig = getEnvConfig();
const aiCheck = validateStartupEnv(envConfig);
const activeAi = getActiveAiProvider(envConfig);

console.log(`[COMMERCIA Server] Environment file: ${SERVER_ENV_PATH} (${ENV_FILE_EXISTS ? "loaded" : "not found"})`);
console.log(
  `[COMMERCIA Server] Active AI Provider: ${activeAi.provider} (configured=${activeAi.configured}, model=${activeAi.model}${
    activeAi.baseUrl ? `, base=${activeAi.baseUrl}` : ""
  })`
);
console.log(`[COMMERCIA Server] Allowed CORS origin(s): ${envConfig.clientOrigin}`);

if (!aiCheck.valid) {
  console.warn("[COMMERCIA Server] Optional AI Notice:");
  for (const err of aiCheck.errors) {
    console.warn(` - ${err}`);
  }
  console.warn(
    "Full-stack APIs are running; /api/chat, /api/santa-ai, and /api/labs/chat will return HTTP 503 until OPENAI_API_KEY or GEMINI_API_KEY is configured in server/.env."
  );
}

const app = createApp();
app.listen(envConfig.port, "0.0.0.0", () => {
  console.log(`COMMERCIA Full-Stack API + SQLite listening on http://localhost:${envConfig.port} (db: ${envConfig.dbPath})`);
  console.log("SANTA AI endpoints: POST /api/chat | POST /api/santa-ai | POST /api/labs/chat | GET /api/health");
});
