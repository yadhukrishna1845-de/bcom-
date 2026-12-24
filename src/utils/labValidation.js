export function parseNumericInput(value) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return { valid: false, value: null, error: "Value is required." };
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return { valid: false, value: null, error: "Enter a valid finite number." };
  }
  return { valid: true, value: num, error: null };
}

export function requireNonNegative(value, label = "Value") {
  const parsed = parseNumericInput(value);
  if (!parsed.valid) return { valid: false, value: null, error: `${label}: ${parsed.error}` };
  if (parsed.value < 0) return { valid: false, value: null, error: `${label} cannot be negative.` };
  return parsed;
}

export function requirePositive(value, label = "Value") {
  const parsed = parseNumericInput(value);
  if (!parsed.valid) return { valid: false, value: null, error: `${label}: ${parsed.error}` };
  if (parsed.value <= 0) return { valid: false, value: null, error: `${label} must be greater than zero.` };
  return parsed;
}

export function sanitizeDisplayText(str) {
  return String(str == null ? "" : str)
    .replace(/[<>]/g, "")
    .trim();
}
