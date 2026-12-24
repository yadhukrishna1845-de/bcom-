import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createRequire } from "node:module";
import {
  sendSantaChatMessage,
  checkSantaHealth,
  resolveSantaEndpoint,
  normalizeBaseUrl,
  getApiBaseUrl
} from "../services/aiChatService.js";
import { buildOfflineTutorReply } from "../services/offlineTutorService.js";

const require = createRequire(import.meta.url);
const labsData = require("../data/labs.json");

test("normalizeBaseUrl & resolveSantaEndpoint handle trailing slashes and /labs routing", () => {
  assert.equal(normalizeBaseUrl("http://localhost:5000///"), "http://localhost:5000");
  assert.equal(resolveSantaEndpoint({ route: "/labs" }, "http://localhost:5000/"), "http://localhost:5000/api/labs/chat");
  assert.equal(resolveSantaEndpoint({ page: "/labs/accounting-journal-ledger" }, ""), "/api/labs/chat");
  assert.equal(resolveSantaEndpoint({ route: "/syllabus/labs" }, ""), "/api/santa-ai");
});

test("sendSantaChatMessage parses successful chat responses and handles 400/401/429/503/HTML/network errors", async () => {
  let lastPath = "";
  let lastContext = null;
  const srv = http.createServer((req, res) => {
    lastPath = req.url;
    if (req.method === "GET" && req.url === "/api/health") {
      res.setHeader("Content-Type", "application/json");
      res.statusCode = 200;
      res.end(JSON.stringify({ success: true, status: "healthy", geminiConfigured: true, geminiModel: "gemini-2.5-flash" }));
      return;
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const parsed = JSON.parse(body);
      lastContext = parsed.context;
      if (parsed.message === "trigger-html") {
        res.setHeader("Content-Type", "text/html");
        res.statusCode = 200;
        res.end("<!doctype html><html><body>SPA fallback</body></html>");
        return;
      }
      res.setHeader("Content-Type", "application/json");
      if (parsed.message === "trigger-401") {
        res.statusCode = 401;
        res.end(JSON.stringify({ success: false, error: { code: "GEMINI_AUTH_ERROR", message: "Invalid API key." } }));
        return;
      }
      if (parsed.message === "trigger-429") {
        res.statusCode = 429;
        res.end(JSON.stringify({ success: false, error: { code: "RATE_LIMITED", message: "Too many requests." } }));
        return;
      }
      if (parsed.message === "trigger-503") {
        res.statusCode = 503;
        res.end(JSON.stringify({ success: false, error: { code: "API_UNAVAILABLE", message: "No key." } }));
        return;
      }
      res.statusCode = 200;
      res.end(JSON.stringify({
        success: true,
        reply: `Tutor reply for: ${parsed.context?.labName || "home"}`,
        sessionId: parsed.sessionId || "s1",
        usage: { remainingRequests: 14 },
        disclaimer: "Educational assistance."
      }));
    });
  });

  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${srv.address().port}`;

  try {
    const health = await checkSantaHealth({ baseUrl });
    assert.equal(health.reachable, true);
    assert.equal(health.status, "live");

    const ok = await sendSantaChatMessage({
      message: "Help me",
      sessionId: "s1",
      context: { page: "/labs", labName: "Journal Simulator" },
      baseUrl: `${baseUrl}/`
    });
    assert.equal(ok.ok, true);
    assert.equal(lastPath, "/api/labs/chat");
    assert.equal(lastContext.route, "/labs");
    assert.match(ok.reply, /Journal Simulator/);
    assert.equal(ok.remainingRequests, 14);

    const htmlFallback = await sendSantaChatMessage({ message: "trigger-html", baseUrl });
    assert.equal(htmlFallback.ok, false);
    assert.equal(htmlFallback.code, "INVALID_RESPONSE");

    const auth = await sendSantaChatMessage({ message: "trigger-401", baseUrl });
    assert.equal(auth.ok, false);
    assert.equal(auth.status, 401);
    assert.equal(auth.code, "GEMINI_AUTH_ERROR");

    const rl = await sendSantaChatMessage({ message: "trigger-429", baseUrl });
    assert.equal(rl.ok, false);
    assert.equal(rl.status, 429);
    assert.equal(rl.code, "RATE_LIMITED");

    const unavail = await sendSantaChatMessage({ message: "trigger-503", baseUrl });
    assert.equal(unavail.ok, false);
    assert.equal(unavail.status, 503);

    const offline = await sendSantaChatMessage({ message: "hi", baseUrl: "http://127.0.0.1:59999" });
    assert.equal(offline.ok, false);
    assert.equal(offline.code, "NETWORK_ERROR");

    const offlineHealth = await checkSantaHealth({ baseUrl: "http://127.0.0.1:59999" });
    assert.equal(offlineHealth.status, "unreachable");
  } finally {
    srv.closeAllConnections?.();
    srv.close();
  }
});

test("buildOfflineTutorReply provides lab/formula guidance cleanly and preserves timed-exam lockout", () => {
  const examReply = buildOfflineTutorReply({
    message: "What is option A?",
    context: { page: "/labs/mock-exam", examMode: "timed" }
  });
  assert.match(examReply, /disabled while a timed mock examination is in progress/i);

  const labReply = buildOfflineTutorReply({
    message: "Help me solve this lab",
    context: { page: "/labs/accounting-journal-ledger", labId: "accounting-journal-ledger", hintLevel: 2 },
    labs: labsData
  });
  assert.match(labReply, /Journal & T-Ledger/i);
  assert.match(labReply, /Hint Guidance/i);

  const ratioReply = buildOfflineTutorReply({
    message: "Explain Current Ratio",
    context: { page: "/" }
  });
  assert.match(ratioReply, /Current Assets \/ Current Liabilities/);
  assert.equal(typeof getApiBaseUrl(), "string");
});
