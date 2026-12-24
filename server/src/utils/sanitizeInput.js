export function sanitizeString(str, maxLen = 500) {
  if (typeof str !== "string") return "";
  // Strip control characters except newlines/tabs, trim whitespace
  const cleaned = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}
