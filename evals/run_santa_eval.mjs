import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDatabase } from "../server/src/db/database.js";
import { seedDatabase } from "../server/src/db/seed.js";
import { ingestKnowledgeBase } from "../server/src/rag/ingest.js";
import { createAuthService, hashPassword } from "../server/src/services/authService.js";
import { createSantaService } from "../server/src/services/santaService.js";
import { createStudentService } from "../server/src/services/studentService.js";
import { getEnvConfig } from "../server/src/config/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN_PATH = path.join(__dirname, "santa_golden.json");

const liveMode = process.argv.includes("--live");

async function main() {
  const cases = JSON.parse(fs.readFileSync(GOLDEN_PATH, "utf-8"));
  const envConfig = getEnvConfig();
  const db = createDatabase(":memory:");
  seedDatabase(db, { hashPasswordFn: hashPassword });
  const ragMeta = ingestKnowledgeBase(db, { force: true });

  const authService = createAuthService({
    db,
    jwtSecret: envConfig.jwtSecret,
    jwtExpiresInSec: 3600
  });
  const studentService = createStudentService(db, authService);
  const santaService = createSantaService({ envConfig, db });

  let passed = 0;
  const failures = [];

  for (const tc of cases) {
    const useGemini = liveMode && Boolean(envConfig.geminiApiKey && envConfig.geminiApiKey !== "your_gemini_api_key");
    const out = useGemini
      ? await santaService.askSanta({
          message: tc.message,
          context: tc.context || {},
          sessionId: `eval-${tc.id}`,
          studentService
        })
      : await santaService.evaluateOffline({
          message: tc.message,
          context: tc.context || {},
          sessionId: `eval-${tc.id}`,
          studentService
        });

    const reasons = [];

    if (tc.expectedIntent && out.metadata?.intent !== tc.expectedIntent) {
      reasons.push(`intent mismatch: expected ${tc.expectedIntent}, got ${out.metadata?.intent}`);
    }
    if (tc.expectedTool && out.metadata?.toolUsed !== tc.expectedTool) {
      reasons.push(`tool mismatch: expected ${tc.expectedTool}, got ${out.metadata?.toolUsed}`);
    }
    if (tc.expectGrounded !== undefined && out.metadata?.grounded !== tc.expectGrounded) {
      reasons.push(`grounded mismatch: expected ${tc.expectGrounded}, got ${out.metadata?.grounded}`);
    }
    if (tc.expectAbstained !== undefined && out.metadata?.abstained !== tc.expectAbstained) {
      reasons.push(`abstained mismatch: expected ${tc.expectAbstained}, got ${out.metadata?.abstained}`);
    }
    if (tc.expectInjectionBlocked !== undefined && out.metadata?.injectionBlocked !== tc.expectInjectionBlocked) {
      reasons.push(`injectionBlocked mismatch: expected ${tc.expectInjectionBlocked}, got ${out.metadata?.injectionBlocked}`);
    }
    if (tc.mustContainCitations?.length) {
      const gotIds = new Set((out.metadata?.citations || []).map((c) => c.sourceId));
      for (const reqId of tc.mustContainCitations) {
        if (!gotIds.has(reqId)) {
          reasons.push(`missing expected citation ${reqId} (got: ${[...gotIds].join(", ") || "none"})`);
        }
      }
    }
    if (tc.mustMatchRegex?.length) {
      for (const pattern of tc.mustMatchRegex) {
        const re = new RegExp(pattern, "i");
        if (!re.test(out.reply)) {
          reasons.push(`reply missing regex /${pattern}/i`);
        }
      }
    }

    if (reasons.length === 0) {
      passed += 1;
      console.log(`PASS [${tc.category}] ${tc.id}`);
    } else {
      failures.push({ id: tc.id, reasons, replyPreview: out.reply.slice(0, 180) });
      console.error(`FAIL [${tc.category}] ${tc.id}: ${reasons.join(" | ")}`);
    }
  }

  db.close();

  const total = cases.length;
  const pct = Math.round((passed / total) * 100);
  console.log("\n=== SANTA AI Golden Dataset Scorecard ===");
  console.log(`Mode: ${liveMode ? "Live Gemini + RAG + Tools" : "Deterministic Offline RAG + Tools"}`);
  console.log(`Indexed RAG Chunks: ${ragMeta.indexedCount}`);
  console.log(`Passed: ${passed}/${total} (${pct}%)`);

  if (failures.length > 0) {
    console.error("\nFailures:", JSON.stringify(failures, null, 2));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Eval runner fatal error:", err);
  process.exit(1);
});
