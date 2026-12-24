import { formatError } from "../utils/responseFormatter.js";

export function errorHandler(err, _req, res, _next) {
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json(formatError("MALFORMED_JSON", "Malformed JSON request payload."));
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json(formatError("PAYLOAD_TOO_LARGE", "Request payload exceeds server limit."));
  }
  if (err?.message && err.message.startsWith("CORS")) {
    return res.status(403).json(formatError("FORBIDDEN_ORIGIN", "Origin not allowed by server policy."));
  }
  const status = Number(err?.status) || 500;
  const code = err?.code || "INTERNAL_ERROR";
  const safeMessage =
    status >= 500 && !err?.isPublic
      ? "A server error occurred. Your existing progress has not been affected."
      : err?.message || "Unexpected request error.";

  if (process.env.NODE_ENV !== "test") {
    console.error(`[COMMERCIA Server] ${code} (${status}):`, err?.message || "Unknown error");
  }
  return res.status(status).json(formatError(code, safeMessage));
}
