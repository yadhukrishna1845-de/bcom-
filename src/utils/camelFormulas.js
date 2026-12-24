/**
 * Pure Educational CAMEL Scoring & Radar Chart Data Generator.
 * Note: Clearly distinguishes higher-is-better vs lower-is-better indicators.
 */

function scoreHigherBetter(val, bands) {
  // bands: [minFor5, minFor4, minFor3, minFor2]
  if (val >= bands[0]) return 5;
  if (val >= bands[1]) return 4;
  if (val >= bands[2]) return 3;
  if (val >= bands[3]) return 2;
  return 1;
}

function scoreLowerBetter(val, bands) {
  // bands: [maxFor5, maxFor4, maxFor3, maxFor2]
  if (val <= bands[0]) return 5;
  if (val <= bands[1]) return 4;
  if (val <= bands[2]) return 3;
  if (val <= bands[3]) return 2;
  return 1;
}

export function scoreCamelBank(indicators) {
  if (!indicators) return { valid: false, error: "Indicators are required." };

  const fields = [
    ["car", "Capital Adequacy Ratio (%)", 0, 50],
    ["gnpa", "Gross NPA Ratio (%)", 0, 40],
    ["pcr", "Provision Coverage Ratio (%)", 0, 100],
    ["costToIncome", "Cost-to-Income Ratio (%)", 0, 100],
    ["roa", "Return on Assets (%)", -10, 10],
    ["nim", "Net Interest Margin (%)", 0, 15],
    ["liquidRatio", "Liquid Asset Ratio (%)", 0, 100],
    ["ltd", "Loan-to-Deposit Ratio (%)", 0, 150]
  ];

  for (const [k, label, min, max] of fields) {
    const val = Number(indicators[k]);
    if (indicators[k] === "" || indicators[k] === undefined || !Number.isFinite(val) || val < min || val > max) {
      return { valid: false, error: `${label} must be between ${min} and ${max}.` };
    }
  }

  const car = Number(indicators.car);
  const gnpa = Number(indicators.gnpa);
  const pcr = Number(indicators.pcr);
  const cti = Number(indicators.costToIncome);
  const roa = Number(indicators.roa);
  const nim = Number(indicators.nim);
  const liq = Number(indicators.liquidRatio);
  const ltd = Number(indicators.ltd);

  // C: Higher CAR is better
  const C = scoreHigherBetter(car, [16, 13.5, 11.5, 9]);
  // A: Lower GNPA is better, Higher PCR is better
  const gnpaScore = scoreLowerBetter(gnpa, [1.5, 3.0, 5.0, 8.0]);
  const pcrScore = scoreHigherBetter(pcr, [75, 65, 55, 40]);
  const A = Math.round(((gnpaScore * 0.65 + pcrScore * 0.35)) * 10) / 10;
  // M: Lower Cost-to-Income is better
  const M = scoreLowerBetter(cti, [42, 48, 55, 65]);
  // E: Higher ROA and NIM are better
  const roaScore = scoreHigherBetter(roa, [1.6, 1.1, 0.7, 0.3]);
  const nimScore = scoreHigherBetter(nim, [3.8, 3.2, 2.6, 2.0]);
  const E = Math.round(((roaScore + nimScore) / 2) * 10) / 10;
  // L: Higher Liquid Ratio is better; moderate LTD (70-85%) is healthy, very high LTD (>95%) stresses liquidity
  const liqScore = scoreHigherBetter(liq, [22, 17, 13, 9]);
  const ltdScore = ltd <= 80 ? 5 : ltd <= 88 ? 4 : ltd <= 95 ? 3 : ltd <= 105 ? 2 : 1;
  const L = Math.round(((liqScore + ltdScore) / 2) * 10) / 10;

  const overall = Math.round(((C + A + M + E + L) / 5) * 100) / 100;
  const components = [
    { key: "C", name: "Capital Adequacy", score: C },
    { key: "A", name: "Asset Quality", score: A },
    { key: "M", name: "Management", score: M },
    { key: "E", name: "Earnings", score: E },
    { key: "L", name: "Liquidity", score: L }
  ];

  const sorted = [...components].sort((a, b) => b.score - a.score);

  return {
    valid: true,
    error: null,
    components,
    overallScore: overall,
    strongest: sorted[0],
    weakest: sorted[sorted.length - 1],
    disclaimer: "Educational CAMEL model only; official supervisory ratings use non-public regulatory data."
  };
}

export function buildCamelRadarData(bankAResult, bankBResult, bankAName = "Bank A", bankBName = "Bank B") {
  if (!bankAResult?.valid || !bankBResult?.valid) return [];
  return bankAResult.components.map((comp, idx) => ({
    dimension: comp.name,
    [bankAName]: comp.score,
    [bankBName]: bankBResult.components[idx]?.score ?? 0
  }));
}
