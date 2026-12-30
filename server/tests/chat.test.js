import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { GeminiClientError, createGeminiClient, sanitizeSecretErrorMessage } from "../src/config/gemini.js";
import { createOpenAiCompatibleClient, redactAiSecret } from "../src/config/openaiClient.js";
import { getActiveAiProvider } from "../src/config/env.js";

function startEphemeral(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test("GET /api/health returns healthy status without exposing secrets", async () => {
  const app = createApp();
  const { server, baseUrl } = await startEphemeral(app);
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.status, "healthy");
    assert.equal(body.service, "SANTA AI");
    assert.equal(typeof body.geminiConfigured, "boolean");
    assert.equal(body.geminiApiKey, undefined);
  } finally {
    server.close();
  }
});

test("POST /api/chat returns formatted Gemini reply and injects hint-first + exam integrity instructions", async () => {
  let capturedSystemPrompt = "";
  const mockGemini = {
    async generateReply({ systemInstruction }) {
      capturedSystemPrompt = systemInstruction;
      return "Hint: Identify whether Cash increases (Debit) or decreases (Credit).";
    }
  };
  const app = createApp({ geminiClientOverride: mockGemini });
  const { server, baseUrl } = await startEphemeral(app);
  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "How do I solve this entry?",
        sessionId: "sess-1",
        history: [],
        context: {
          page: "/labs/accounting-journal-ledger",
          pageType: "lab",
          labId: "accounting-journal-ledger",
          labName: "Journal Simulator",
          difficulty: "easy",
          hintLevel: 1
        }
      })
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.match(body.reply, /Hint:/);
    assert.ok(body.disclaimer.includes("educational assistance"));
    assert.match(capturedSystemPrompt, /Hint-First Pedagogy/);
    assert.match(capturedSystemPrompt, /Journal Simulator/);
  } finally {
    server.close();
  }
});

test("POST /api/chat handles missing API key, upstream errors, and timeouts gracefully", async () => {
  const noKeyApp = createApp({ envOverrides: { geminiApiKey: "" } });
  const srv1 = await startEphemeral(noKeyApp);
  try {
    const res = await fetch(`${srv1.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Hello" })
    });
    const body = await res.json();
    assert.equal(res.status, 503);
    assert.equal(body.error.code, "API_UNAVAILABLE");
  } finally {
    srv1.server.close();
  }

  const timeoutApp = createApp({
    geminiClientOverride: {
      async generateReply() {
        throw new GeminiClientError("TIMEOUT", "The response is taking longer than expected. Please try again.", 504);
      }
    }
  });
  const srv2 = await startEphemeral(timeoutApp);
  try {
    const res = await fetch(`${srv2.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Hello" })
    });
    const body = await res.json();
    assert.equal(res.status, 504);
    assert.equal(body.error.code, "TIMEOUT");
  } finally {
    srv2.server.close();
  }
});

test("POST /api/santa-ai and /api/labs/chat accept syllabus, practical-labs, and explicit route context", async () => {
  const mockGemini = {
    async generateReply() {
      return "Hint: Check your Debit and Credit totals carefully.";
    }
  };
  const app = createApp({ geminiClientOverride: mockGemini });
  const { server, baseUrl } = await startEphemeral(app);
  try {
    for (const [ep, pageType, route] of [
      ["/api/labs/chat", "lab", "/labs"],
      ["/api/santa-ai", "syllabus", "/syllabus"],
      ["/api/santa-ai", "practical-labs", "/syllabus/labs"]
    ]) {
      const res = await fetch(`${baseUrl}${ep}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Explain Current Ratio",
          context: { page: route, route, pageType, hintLevel: 1 }
        })
      });
      const body = await res.json();
      assert.equal(res.status, 200, `${ep} (${pageType}) failed`);
      assert.equal(body.success, true);
    }
  } finally {
    server.close();
  }
});

test("createGeminiClient retries once on transient 503 overload and redacts secrets in logs", async () => {
  const redacted = sanitizeSecretErrorMessage(
    new Error("Bad key AIzaSyFAKEKEY1234567890abcdef rejected"),
    "AIzaSyFAKEKEY1234567890abcdef"
  );
  assert.ok(!redacted.includes("AIzaSy"));
  assert.ok(redacted.includes("[REDACTED_KEY]"));

  let calls = 0;
  const retryingClient = createGeminiClient("fake-test-key", {
    retryDelayMs: 10,
    aiOverride: {
      models: {
        async generateContent() {
          calls += 1;
          if (calls === 1) {
            const err = new Error("503 Service Unavailable: overloaded");
            err.status = 503;
            throw err;
          }
          return { text: "Recovered after retry!" };
        }
      }
    }
  });
  const reply = await retryingClient.generateReply({
    model: "gemini-2.5-flash",
    systemInstruction: "test",
    contents: [],
    timeoutMs: 5000
  });
  assert.equal(calls, 2);
  assert.equal(reply, "Recovered after retry!");

  const alwaysOverloaded = createGeminiClient("fake-test-key", {
    retryDelayMs: 10,
    aiOverride: {
      models: {
        async generateContent() {
          const err = new Error("Model overloaded");
          err.status = 503;
          throw err;
        }
      }
    }
  });
  await assert.rejects(
    () =>
      alwaysOverloaded.generateReply({
        model: "gemini-2.5-flash",
        systemInstruction: "test",
        contents: [],
        timeoutMs: 5000
      }),
    (err) => err.status === 503 && err.code === "GEMINI_OVERLOADED"
  );
});

test("OpenAI-compatible client supports custom base URLs, retries 503, handles 401/429, and redacts keys", async () => {
  const redacted = redactAiSecret(new Error("Invalid Bearer gsk_FAKEKEY1234567890abcdef"));
  assert.ok(!redacted.includes("gsk_FAKEKEY"));
  assert.ok(redacted.includes("[REDACTED_KEY]"));

  let capturedUrl = "";
  let capturedBody = null;
  let attempts = 0;

  const client = createOpenAiCompatibleClient({
    apiKey: "gsk_TEST_KEY_12345",
    baseUrl: "https://api.groq.com/openai/v1/",
    retryDelayMs: 10,
    fetchImpl: async (url, init) => {
      capturedUrl = url;
      capturedBody = JSON.parse(init.body);
      attempts += 1;
      if (attempts === 1) {
        return new Response(JSON.stringify({ error: { message: "Overloaded" } }), {
          status: 503,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "Fast Groq reply!" } }]
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
  });

  const reply = await client.generateReply({
    model: "llama-3.3-70b-versatile",
    systemInstruction: "Be concise.",
    contents: [{ role: "user", parts: [{ text: "What is Current Ratio?" }] }]
  });
  assert.equal(attempts, 2);
  assert.equal(capturedUrl, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(capturedBody.model, "llama-3.3-70b-versatile");
  assert.equal(capturedBody.messages[0].role, "system");
  assert.equal(capturedBody.messages[1].role, "user");
  assert.equal(reply, "Fast Groq reply!");

  const activePrimary = getActiveAiProvider({
    aiProvider: "auto",
    openaiApiKey: "gsk_real_key_value",
    openaiBaseUrl: "https://api.groq.com/openai/v1",
    openaiModel: "llama-3.3-70b-versatile",
    geminiApiKey: "AIza_backup"
  });
  assert.equal(activePrimary.provider, "gemini");
  assert.equal(activePrimary.configured, true);

  const explicitOpenAi = getActiveAiProvider({
    aiProvider: "openai",
    openaiApiKey: "gsk_real_key_value",
    openaiBaseUrl: "https://api.groq.com/openai/v1",
    openaiModel: "llama-3.3-70b-versatile",
    geminiApiKey: "AIza_backup"
  });
  assert.equal(explicitOpenAi.provider, "openai");
  assert.equal(explicitOpenAi.configured, true);

  const authFailClient = createOpenAiCompatibleClient({
    apiKey: "sk-bad-key",
    retryDelayMs: 10,
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: { message: "Invalid API key" } }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      })
  });
  await assert.rejects(
    () => authFailClient.generateReply({ model: "gpt-4o-mini", systemInstruction: "s", contents: [] }),
    (err) => err.status === 401 && err.code === "AI_AUTH_ERROR"
  );

  // /api/health reports OpenAI-compatible provider cleanly without leaking key
  const app = createApp({
    envOverrides: {
      aiProvider: "auto",
      openaiApiKey: "gsk_secret_do_not_leak",
      openaiBaseUrl: "https://api.groq.com/openai/v1",
      openaiModel: "llama-3.3-70b-versatile"
    }
  });
  const { server, baseUrl } = await startEphemeral(app);
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.aiConfigured, true);
    assert.equal(body.aiProvider, "openai");
    assert.equal(body.aiModel, "llama-3.3-70b-versatile");
    assert.ok(!JSON.stringify(body).includes("gsk_secret_do_not_leak"));
  } finally {
    server.close();
  }
});

test("createGeminiClient omits thinkingBudget on Gemini 3.x and falls back on 404 deprecated model", async () => {
  const seenCalls = [];
  const client = createGeminiClient("fake-test-key", {
    retryDelayMs: 10,
    aiOverride: {
      models: {
        async generateContent({ model, config }) {
          seenCalls.push({ model, hasThinkingConfig: Boolean(config?.thinkingConfig) });
          if (model === "gemini-2.5-flash") {
            const err = new Error("This model models/gemini-2.5-flash is no longer available to new users.");
            err.status = 404;
            throw err;
          }
          return { text: "Finance is the management of money, investments, and capital." };
        }
      }
    }
  });
  const reply = await client.generateReply({
    model: "gemini-2.5-flash",
    systemInstruction: "test",
    contents: [],
    timeoutMs: 5000
  });
  assert.match(reply, /Finance is the management/);
  assert.deepEqual(seenCalls, [
    { model: "gemini-2.5-flash", hasThinkingConfig: true },
    { model: "gemini-3.5-flash-lite", hasThinkingConfig: false }
  ]);
});

test("SANTA AI falls back from primary Gemini to OpenAI-compatible client on rate limit or 503", async () => {
  let openAiCalled = false;
  const app = createApp({
    geminiClientOverride: {
      async generateReply() {
        throw new GeminiClientError("GEMINI_RATE_LIMITED", "Rate limited", 429);
      }
    },
    openAiClientOverride: {
      async generateReply() {
        openAiCalled = true;
        return "Fallback reply from OpenAI-compatible provider.";
      }
    }
  });
  const { server, baseUrl } = await startEphemeral(app);
  try {
    const res = await fetch(`${baseUrl}/api/santa-ai`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "What is finance?" })
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(openAiCalled, true);
    assert.match(body.reply, /Fallback reply/);
  } finally {
    server.close();
  }
});
