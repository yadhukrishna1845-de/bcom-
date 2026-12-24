import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

test("Rate limiter blocks excessive chat requests with HTTP 429 RATE_LIMITED", async () => {
  const app = createApp({
    envOverrides: { rateLimitMax: 2, rateLimitWindowMs: 60000 },
    geminiClientOverride: {
      async generateReply() {
        return "Sample educational reply.";
      }
    }
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const send = () =>
      fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Define Current Ratio" })
      });

    const r1 = await send();
    const r2 = await send();
    const r3 = await send();

    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);
    const body3 = await r3.json();
    assert.equal(body3.success, false);
    assert.equal(body3.error.code, "RATE_LIMITED");
  } finally {
    server.close();
  }
});
