/**
 * Currency & metric formatters for Company Library (₹ Crore & percentages).
 */

export function formatCrores(val, unit = "₹ Crore") {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) {
    return "Not available";
  }
  const num = Math.round(Number(val));
  return `₹${num.toLocaleString("en-IN")} Cr`;
}

export function formatPct(val, decimals = 2) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) {
    return "Not available";
  }
  return `${Number(val).toFixed(decimals)}%`;
}

export function formatMultiple(val, suffix = "x") {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) {
    return "Not available";
  }
  return `${Number(val).toFixed(2)}${suffix}`;
}
