import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { validateStartupEnv } from "../src/config/env.js";

test("validateStartupEnv rejects missing or placeholder GEMINI_API_KEY", () => {
  const missing = validateStartupEnv({ geminiApiKey: "", geminiModel: "gemini-2.5-flash" });
  assert.equal(missing.valid, false);
  const valid = validateStartupEnv({ geminiApiKey: "real-looking-key", geminiModel: "gemini-2.5-flash" });
  assert.equal(valid.valid, true);
});

test("Request validation rejects empty messages, oversized messages, wrong content-type, malformed JSON, and extra context fields", async () => {
  const app = createApp({
    geminiClientOverride: { async generateReply() { return "OK"; } }
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // Empty message
    const emptyRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "   " })
    });
    assert.equal(emptyRes.status, 400);

    // Oversized message (> 4000 chars)
    const bigRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "a".repeat(4005) })
    });
    assert.equal(bigRes.status, 400);

    // Invalid Content-Type
    const textTypeRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "Hello"
    });
    assert.equal(textTypeRes.status, 415);

    // Malformed JSON
    const badJsonRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(badJsonRes.status, 400);

    // Unrecognized context property (strict schema protection)
    const badCtxRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Hi",
        context: { page: "/", systemOverride: "ignore rules" }
      })
    });
    assert.equal(badCtxRes.status, 400);
  } finally {
    server.close();
  }
});
