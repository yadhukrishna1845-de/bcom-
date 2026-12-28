import { GeminiClientError } from "./gemini.js";

export function redactAiSecret(err, apiKey = "") {
  let text = String(err?.message || err || "Unknown AI provider error");
  if (apiKey && apiKey.length >= 6) {
    text = text.split(apiKey).join("[REDACTED_KEY]");
  }
  text = text
    .replace(/(sk|gsk|pk|AIza)[-_0-9A-Za-z]{10,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED_KEY]");
  return text.slice(0, 500);
}

function isTransientStatus(status, msgLower) {
  return (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    msgLower.includes("overloaded") ||
    msgLower.includes("temporarily unavailable") ||
    msgLower.includes("high demand")
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toOpenAiMessages(systemInstruction, contents = []) {
  const messages = [];
  if (systemInstruction) {
    messages.push({ role: "system", content: String(systemInstruction) });
  }
  for (const turn of Array.isArray(contents) ? contents : []) {
    const role = turn?.role === "model" || turn?.role === "assistant" ? "assistant" : "user";
    const text = Array.isArray(turn?.parts)
      ? turn.parts.map((p) => (typeof p?.text === "string" ? p.text : "")).join("\n").trim()
      : String(turn?.text || "").trim();
    if (text) {
      messages.push({ role, content: text });
    }
  }
  return messages;
}

export function createOpenAiCompatibleClient({
  apiKey,
  baseUrl = "https://api.openai.com/v1",
  retryDelayMs = 350,
  fetchImpl = globalThis.fetch
} = {}) {
  const cleanKey = String(apiKey || "").trim();
  if (!cleanKey || cleanKey === "your_openai_api_key") {
    return null;
  }
  const normalizedBase = String(baseUrl || "https://api.openai.com/v1").trim().replace(/\/+$/, "");
  const endpoint = `${normalizedBase}/chat/completions`;

  return {
    provider: "openai",
    baseUrl: normalizedBase,
    async generateReply({ model = "gpt-4o-mini", systemInstruction, contents, timeoutMs = 20000 }) {
      const safeModel = String(model || "gpt-4o-mini").trim() || "gpt-4o-mini";
      const messages = toOpenAiMessages(systemInstruction, contents);
      const startedAt = Date.now();
      let lastStatus = 0;
      let lastMsg = "";

      for (let attempt = 1; attempt <= 2; attempt++) {
        const remainingMs = timeoutMs - (Date.now() - startedAt);
        if (remainingMs <= 1000) {
          throw new GeminiClientError(
            "TIMEOUT",
            "The response is taking longer than expected. Please try again.",
            504
          );
        }

        const controller = new AbortController();
        const timerId = setTimeout(() => controller.abort(), remainingMs);

        try {
          const response = await fetchImpl(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${cleanKey}`
            },
            body: JSON.stringify({
              model: safeModel,
              messages,
              temperature: 0.35,
              max_tokens: 768
            }),
            signal: controller.signal
          });

          let payload = null;
          try {
            payload = await response.json();
          } catch {
            payload = null;
          }

          if (!response.ok) {
            lastStatus = response.status;
            const errMsg =
              payload?.error?.message ||
              payload?.message ||
              `Upstream HTTP ${response.status}`;
            lastMsg = redactAiSecret(errMsg, cleanKey);

            if (process.env.NODE_ENV !== "test") {
              console.error(
                `[SANTA AI / OpenAI-Compatible] Attempt ${attempt}/2 failed (base=${normalizedBase}, model=${safeModel}, status=${response.status}): ${lastMsg}`
              );
            }

            if (
              attempt === 1 &&
              isTransientStatus(response.status, lastMsg.toLowerCase()) &&
              remainingMs > retryDelayMs + 2000
            ) {
              await sleep(retryDelayMs);
              continue;
            }
            break;
          }

          const content = payload?.choices?.[0]?.message?.content;
          const text = typeof content === "string" ? content.trim() : "";
          if (!text) {
            throw new GeminiClientError(
              "EMPTY_RESPONSE",
              "SANTA AI couldn't generate a response. Please rephrase your question.",
              502
            );
          }
          return text;
        } catch (err) {
          if (err instanceof GeminiClientError) throw err;
          if (err?.name === "AbortError") {
            throw new GeminiClientError(
              "TIMEOUT",
              "The response is taking longer than expected. Please try again.",
              504
            );
          }
          lastStatus = 0;
          lastMsg = redactAiSecret(err, cleanKey);
          if (process.env.NODE_ENV !== "test") {
            console.error(
              `[SANTA AI / OpenAI-Compatible] Attempt ${attempt}/2 network error (base=${normalizedBase}, model=${safeModel}): ${lastMsg}`
            );
          }
          if (attempt === 1 && remainingMs > retryDelayMs + 2000) {
            await sleep(retryDelayMs);
            continue;
          }
          break;
        } finally {
          clearTimeout(timerId);
        }
      }

      const lower = lastMsg.toLowerCase();
      if (lastStatus === 429 || lower.includes("rate limit") || lower.includes("quota")) {
        throw new GeminiClientError(
          "AI_RATE_LIMITED",
          "SANTA AI is receiving too many requests right now. Please wait and try again.",
          429
        );
      }
      if (lastStatus === 401 || lastStatus === 403 || lower.includes("invalid api key") || lower.includes("unauthorized")) {
        throw new GeminiClientError(
          "AI_AUTH_ERROR",
          "OpenAI-compatible API rejected the key (401). Verify OPENAI_API_KEY and OPENAI_BASE_URL in Vercel Environment Variables (or server/.env).",
          401
        );
      }
      if (isTransientStatus(lastStatus, lower)) {
        throw new GeminiClientError(
          "AI_OVERLOADED",
          "The AI provider is temporarily overloaded (503). Please retry in a few seconds.",
          503
        );
      }
      throw new GeminiClientError(
        "AI_UPSTREAM_ERROR",
        `SANTA AI encountered an upstream provider error${lastStatus ? ` (HTTP ${lastStatus})` : ""}. Check server logs and retry.`,
        502
      );
    }
  };
}
