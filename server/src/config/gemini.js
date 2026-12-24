import { GoogleGenAI } from "@google/genai";

export class GeminiClientError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
    this.isPublic = true;
  }
}

export function createGeminiClient(apiKey) {
  if (!apiKey || apiKey === "your_gemini_api_key") {
    return null;
  }
  const ai = new GoogleGenAI({ apiKey });

  return {
    async generateReply({ model, systemInstruction, contents, timeoutMs = 25000 }) {
      let timerId = null;
      const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => {
          reject(new GeminiClientError("TIMEOUT", "The response is taking longer than expected. Please try again.", 504));
        }, timeoutMs);
      });

      try {
        const result = await Promise.race([
          ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
              temperature: 0.4
            }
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
      } catch (err) {
        if (err instanceof GeminiClientError) throw err;
        const msg = String(err?.message || "").toLowerCase();
        const status = Number(err?.status || err?.code || 0);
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
            "Gemini API rejected the server API key (401). Verify GEMINI_API_KEY in server/.env.",
            401
          );
        }
        throw new GeminiClientError(
          "GEMINI_ERROR",
          "SANTA AI is temporarily unavailable. Your learning progress has not been affected.",
          502
        );
      } finally {
        if (timerId) clearTimeout(timerId);
      }
    }
  };
}
