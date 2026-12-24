export function formatINR(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "₹0";
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function formatLPA(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "₹0 LPA";
  const lakhs = n / 100000;
  return `₹${lakhs.toFixed(1)} LPA`;
}

export function formatSalaryRange(band) {
  if (!band) return "Indicative";
  return `${formatLPA(band.min)} – ${formatLPA(band.max)}`;
}
