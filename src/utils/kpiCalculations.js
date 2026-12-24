/**
 * Pure KPI aggregation and grouping engine for Dashboard Builder.
 */

export function computeKpiAggregation(rows = [], column, aggregation = "sum") {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { valid: false, error: "No dataset rows match active filters.", value: 0 };
  }
  if (!column) {
    return { valid: false, error: "Select a numeric column to aggregate.", value: 0 };
  }

  if (aggregation === "count") {
    const nonEmpty = rows.filter((r) => r[column] !== "" && r[column] !== null && r[column] !== undefined);
    return { valid: true, error: null, value: nonEmpty.length };
  }

  const nums = rows
    .map((r) => Number(r[column]))
    .filter((n) => Number.isFinite(n));

  if (nums.length === 0) {
    return { valid: false, error: `Column "${column}" has no valid numeric values in selection.`, value: 0 };
  }

  if (aggregation === "sum") {
    return { valid: true, error: null, value: Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100 };
  }
  if (aggregation === "avg") {
    return { valid: true, error: null, value: Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100 };
  }
  if (aggregation === "min") {
    return { valid: true, error: null, value: Math.min(...nums) };
  }
  if (aggregation === "max") {
    return { valid: true, error: null, value: Math.max(...nums) };
  }
  return { valid: false, error: `Unknown aggregation: ${aggregation}`, value: 0 };
}

export function groupRowsForChart(rows = [], groupCol, valueCol, aggregation = "sum") {
  if (!groupCol || !valueCol) return [];
  const buckets = new Map();
  for (const r of rows) {
    const key = String(r[groupCol] || "Unspecified");
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(r);
  }
  const out = [];
  for (const [name, bucketRows] of buckets.entries()) {
    const res = computeKpiAggregation(bucketRows, valueCol, aggregation);
    out.push({ name, value: res.valid ? res.value : 0 });
  }
  return out;
}
