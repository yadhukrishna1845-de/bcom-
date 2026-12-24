/**
 * Pure configurable Income Tax comparison engine for Old vs New Regime (educational).
 */

function computeProgressiveSlabs(taxableIncome, slabs) {
  let prevCap = 0;
  let totalSlabTax = 0;
  const breakdown = [];

  for (const s of slabs) {
    const cap = s.upTo === null ? Infinity : Number(s.upTo);
    const slice = Math.max(0, Math.min(taxableIncome, cap) - prevCap);
    const tax = Math.round(slice * s.rate);
    breakdown.push({
      rangeLabel: s.upTo === null ? `Above ₹${(prevCap / 100000).toFixed(1)}L` : `₹${(prevCap / 100000).toFixed(1)}L – ₹${(cap / 100000).toFixed(1)}L`,
      ratePct: Math.round(s.rate * 100),
      taxableSlice: Math.round(slice),
      tax
    });
    totalSlabTax += tax;
    prevCap = cap;
    if (taxableIncome <= cap) break;
  }

  return { totalSlabTax, breakdown };
}

function computeSurcharge(taxAfterRebate, taxableIncome, maxSurchargeRate) {
  let rate = 0;
  if (taxableIncome > 50000000) rate = Math.min(0.37, maxSurchargeRate);
  else if (taxableIncome > 20000000) rate = Math.min(0.25, maxSurchargeRate);
  else if (taxableIncome > 10000000) rate = 0.15;
  else if (taxableIncome > 5000000) rate = 0.10;
  return { rate, surcharge: Math.round(taxAfterRebate * rate) };
}

export function calculateIncomeTax(
  {
    financialYear = "FY 2024-25",
    ageCategory = "below60",
    salaryIncome = 0,
    otherIncome = 0,
    deductions = 0,
    exemptions = 0,
    regime = "new"
  },
  taxRulesConfig
) {
  const fyRule = taxRulesConfig?.financialYears?.[financialYear];
  if (!fyRule) {
    return { valid: false, error: `Unsupported financial year: ${financialYear}` };
  }

  const sal = Number(salaryIncome);
  const oth = Number(otherIncome);
  const ded = Number(deductions);
  const exm = Number(exemptions);

  for (const [lbl, val] of [
    ["Annual salary income", sal],
    ["Other income", oth],
    ["Deductions", ded],
    ["Exemptions", exm]
  ]) {
    if (!Number.isFinite(val) || val < 0) {
      return { valid: false, error: `${lbl} must be a non-negative number.` };
    }
  }

  const regKey = String(regime).toLowerCase() === "old" ? "old" : "new";
  const regCfg = regKey === "new" ? fyRule.newRegime : fyRule.oldRegime;
  const slabs = regKey === "new" ? regCfg.slabs : regCfg.slabsByAge[ageCategory] || regCfg.slabsByAge.below60;

  const grossTotalIncome = Math.round(sal + oth);
  const stdDedAllowed = sal > 0 ? Math.min(sal, regCfg.standardDeduction) : 0;
  // Under New Regime, most Chapter VI-A deductions & HRA exemptions are not applicable
  const exemptionsApplied = regKey === "old" ? Math.min(sal, exm) : 0;
  const deductionsApplied = regKey === "old" ? ded : 0;

  const taxableIncome = Math.max(0, Math.round(grossTotalIncome - stdDedAllowed - exemptionsApplied - deductionsApplied));
  const { totalSlabTax, breakdown } = computeProgressiveSlabs(taxableIncome, slabs);

  const rebate =
    taxableIncome <= regCfg.rebateLimit ? Math.min(totalSlabTax, regCfg.rebateMax) : 0;
  const taxAfterRebate = Math.max(0, totalSlabTax - rebate);
  const { rate: surchargeRate, surcharge } = computeSurcharge(
    taxAfterRebate,
    taxableIncome,
    regCfg.maxSurchargeRate
  );
  const taxPlusSurcharge = taxAfterRebate + surcharge;
  const cess = Math.round(taxPlusSurcharge * fyRule.cessRate);
  const finalTax = taxPlusSurcharge + cess;
  const effectiveRatePct =
    grossTotalIncome > 0 ? Math.round((finalTax / grossTotalIncome) * 10000) / 100 : 0;

  return {
    valid: true,
    error: null,
    financialYear,
    assessmentYear: fyRule.assessmentYear,
    regime: regKey,
    grossTotalIncome,
    standardDeduction: stdDedAllowed,
    exemptionsApplied,
    deductionsApplied,
    taxableIncome,
    slabBreakdown: breakdown,
    grossSlabTax: totalSlabTax,
    rebate,
    taxAfterRebate,
    surchargeRatePct: Math.round(surchargeRate * 100),
    surcharge,
    cess,
    finalTax,
    effectiveRatePct
  };
}

export function compareTaxRegimes(inputs, taxRulesConfig) {
  const oldRes = calculateIncomeTax({ ...inputs, regime: "old" }, taxRulesConfig);
  if (!oldRes.valid) return oldRes;
  const newRes = calculateIncomeTax({ ...inputs, regime: "new" }, taxRulesConfig);
  if (!newRes.valid) return newRes;

  const difference = Math.abs(oldRes.finalTax - newRes.finalTax);
  const lowerRegime =
    oldRes.finalTax < newRes.finalTax ? "Old Regime" : newRes.finalTax < oldRes.finalTax ? "New Regime" : "Equal";

  return {
    valid: true,
    error: null,
    oldRegime: oldRes,
    newRegime: newRes,
    difference,
    lowerRegime,
    educationalConclusion:
      lowerRegime === "Equal"
        ? "Under these supplied assumptions, both regimes produce the same estimated tax liability."
        : `Under these supplied educational assumptions, the ${lowerRegime} yields a lower calculated tax by ₹${difference.toLocaleString("en-IN")}. Actual filing choice depends on verified eligible deductions and current Finance Act provisions.`
  };
}
