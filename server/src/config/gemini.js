import { GoogleGenAI } from "@google/genai";

export class GeminiClientError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
    this.isPublic = true;
  }
}

export function sanitizeSecretErrorMessage(err, apiKey = "") {
  let text = String(err?.message || err || "Unknown Gemini error");
  if (apiKey && apiKey.length >= 6) {
    text = text.split(apiKey).join("[REDACTED_KEY]");
  }
  // Redact any Google API key pattern just in case
  text = text.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]");
  return text.slice(0, 500);
}

function isTransientOverloadError(err) {
  const status = Number(err?.status || err?.code || 0);
  const msg = String(err?.message || "").toLowerCase();
  return (
    status === 503 ||
    status === 500 ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("high demand") ||
    msg.includes("try again later")
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createGeminiClient(apiKey, { aiOverride = null, retryDelayMs = 350 } = {}) {
  const cleanKey = String(apiKey || "").trim();
  if (!aiOverride && (!cleanKey || cleanKey === "your_gemini_api_key")) {
    return null;
  }
  const ai = aiOverride || new GoogleGenAI({ apiKey: cleanKey });

  async function callOnce({ model, systemInstruction, contents, timeoutMs }) {
    let timerId = null;
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(
          new GeminiClientError(
            "TIMEOUT",
            "The response is taking longer than expected. Please try again.",
            504
          )
        );
      }, timeoutMs);
    });

    try {
      const config = {
        systemInstruction,
        temperature: 0.35,
        maxOutputTokens: 768
      };
      // Disable thinking overhead on gemini-2.5-flash for near-instant tutor replies
      if (String(model || "").startsWith("gemini-2.5-flash")) {
        config.thinkingConfig = { thinkingBudget: 0 };
      }

      const result = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config
        }),
        timeoutPromise
      ]);

      const text = typeof result?.text === "string" ? result.text.trim() : "";
      if (!text) {
        throw new GeminiClientError(
          "EMPTY_RESPONSE",
          "SANTA AI couldn't generate a response. Please rephrase your question.",
          502
        );
      }
      return text;
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  return {
    async generateReply({ model = "gemini-2.5-flash", systemInstruction, contents, timeoutMs = 25000 }) {
      const safeModel = String(model || "gemini-2.5-flash").trim() || "gemini-2.5-flash";
      const startedAt = Date.now();
      let lastErr = null;

      for (let attempt = 1; attempt <= 2; attempt++) {
        const remainingMs = timeoutMs - (Date.now() - startedAt);
        if (remainingMs <= 1000) {
          throw new GeminiClientError(
            "TIMEOUT",
            "The response is taking longer than expected. Please try again.",
            504
          );
        }

        try {
          return await callOnce({
            model: safeModel,
            systemInstruction,
            contents,
            timeoutMs: remainingMs
          });
        } catch (err) {
          lastErr = err;
          if (err instanceof GeminiClientError) {
            throw err;
          }

          const safeMsg = sanitizeSecretErrorMessage(err, cleanKey);
          const status = Number(err?.status || err?.code || 0);

          if (process.env.NODE_ENV !== "test") {
            console.error(
              `[SANTA AI / Gemini] Attempt ${attempt}/2 failed (model=${safeModel}, status=${status || "n/a"}): ${safeMsg}`
            );
          }

          // Retry ONCE on transient 503/500/overload errors if enough time budget remains
          if (attempt === 1 && isTransientOverloadError(err) && remainingMs > retryDelayMs + 2000) {
            await sleep(retryDelayMs);
            continue;
          }
          break;
        }
      }

      const msg = String(lastErr?.message || "").toLowerCase();
      const status = Number(lastErr?.status || lastErr?.code || 0);

      if (status === 429 || msg.includes("quota") || msg.includes("rate limit") || msg.includes("resource_exhausted")) {
        throw new GeminiClientError(
          "GEMINI_RATE_LIMITED",
          "SANTA AI is receiving too many requests right now. Please wait and try again.",
          429
        );
      }
      if (status === 401 || status === 403 || msg.includes("api key") || msg.includes("api_key_invalid")) {
        throw new GeminiClientError(
          "GEMINI_AUTH_ERROR",
          "Gemini API rejected the server API key (401). Verify GEMINI_API_KEY in server/.env or Vercel Environment Variables.",
          401
        );
      }
      if (isTransientOverloadError(lastErr)) {
        throw new GeminiClientError(
          "GEMINI_OVERLOADED",
          "Gemini is temporarily overloaded (503). Please retry in a few seconds.",
          503
        );
      }
      throw new GeminiClientError(
        "GEMINI_ERROR",
        "SANTA AI encountered an upstream Gemini error. Check server logs and retry.",
        502
      );
    }
  };
}
