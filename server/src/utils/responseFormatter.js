export const DEFAULT_DISCLAIMER =
  "SANTA AI provides educational assistance. Verify important financial, tax, legal, banking, company, and government-exam information using current official sources.";

export function formatSuccess({ reply, sessionId, remainingRequests = null, metadata = null }) {
  return {
    success: true,
    reply,
    sessionId,
    usage: {
      remainingRequests
    },
    ...(metadata ? { metadata } : {}),
    disclaimer: DEFAULT_DISCLAIMER
  };
}

export function formatError(code, message) {
  return {
    success: false,
    error: {
      code,
      message
    }
  };
}
