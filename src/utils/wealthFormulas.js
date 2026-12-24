/**
 * Pure Wealth Portfolio Allocation, Compound FV, and SIP Projection utilities (educational).
 */

export function calculatePortfolioAllocation(holdings) {
  if (!Array.isArray(holdings) || holdings.length === 0) {
    return { valid: false, error: "Add at least one portfolio holding." };
  }

  let totalAmount = 0;
  for (const h of holdings) {
    const amt = Number(h.amount);
    const ret = Number(h.expectedReturnPct);
    if (!Number.isFinite(amt) || amt < 0) {
      return { valid: false, error: `Investment amount for "${h.name || h.category}" cannot be negative.` };
    }
    if (!Number.isFinite(ret) || ret < -20 || ret > 40) {
      return { valid: false, error: `Expected return for "${h.name || h.category}" must be between -20% and 40%.` };
    }
    totalAmount += amt;
  }

  if (totalAmount <= 0) {
    return { valid: false, error: "Total portfolio investment amount must be greater than zero." };
  }

  let weightedReturnPct = 0;
  const riskTotals = { Low: 0, Moderate: 0, High: 0 };
  const categoryTotals = {};

  const enriched = holdings.map((h) => {
    const amt = Number(h.amount);
    const weightPct = Math.round((amt / totalAmount) * 10000) / 100;
    const ret = Number(h.expectedReturnPct);
    weightedReturnPct += (amt / totalAmount) * ret;
    const riskKey = riskTotals[h.risk] !== undefined ? h.risk : "Moderate";
    riskTotals[riskKey] += weightPct;
    categoryTotals[h.category] = (categoryTotals[h.category] || 0) + weightPct;
    return {
      ...h,
      amount: amt,
      weightPct
    };
  });

  const maxCategoryPct = Math.max(...Object.values(categoryTotals));
  const concentrationWarning =
    maxCategoryPct > 65
      ? `High concentration: one category exceeds 65% (${maxCategoryPct.toFixed(1)}%).`
      : "Diversified across multiple asset categories.";

  return {
    valid: true,
    error: null,
    totalAmount: Math.round(totalAmount),
    weightedReturnPct: Math.round(weightedReturnPct * 100) / 100,
    holdings: enriched,
    categoryWeights: Object.entries(categoryTotals).map(([category, weightPct]) => ({
      category,
      weightPct: Math.round(weightPct * 10) / 10
    })),
    riskDistribution: Object.fromEntries(
      Object.entries(riskTotals).map(([k, v]) => [k, Math.round(v * 10) / 10])
    ),
    concentrationWarning
  };
}

export function calculateCompoundFV(pv, annualReturnPct, years, compoundingPerYear = 1) {
  const P = Number(pv);
  const r = Number(annualReturnPct) / 100;
  const t = Number(years);
  const m = Math.max(1, Math.floor(Number(compoundingPerYear) || 1));

  if (!Number.isFinite(P) || P < 0) {
    return { valid: false, error: "Initial investment must be non-negative." };
  }
  if (!Number.isFinite(r) || r < -0.5 || r > 0.5) {
    return { valid: false, error: "Expected annual return must be between -50% and 50%." };
  }
  if (!Number.isFinite(t) || t <= 0 || t > 50) {
    return { valid: false, error: "Investment duration must be between 1 and 50 years." };
  }

  const fv = P * Math.pow(1 + r / m, m * t);
  return {
    valid: true,
    error: null,
    futureValue: Math.round(fv),
    totalGain: Math.round(fv - P)
  };
}

export function calculateSipFV(monthlyAmount, annualReturnPct, years) {
  const pmt = Number(monthlyAmount);
  const annualR = Number(annualReturnPct);
  const t = Number(years);

  if (!Number.isFinite(pmt) || pmt < 0) {
    return { valid: false, error: "Monthly SIP amount must be non-negative." };
  }
  if (!Number.isFinite(annualR) || annualR < 0 || annualR > 40) {
    return { valid: false, error: "SIP expected annual return must be between 0% and 40%." };
  }
  if (!Number.isFinite(t) || t <= 0 || t > 50) {
    return { valid: false, error: "Duration must be between 1 and 50 years." };
  }

  const months = Math.round(t * 12);
  const totalInvested = Math.round(pmt * months);
  if (annualR === 0) {
    return { valid: true, error: null, totalInvested, futureValue: totalInvested, wealthGain: 0 };
  }

  const i = annualR / 12 / 100;
  const fv = pmt * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
  return {
    valid: true,
    error: null,
    totalInvested,
    futureValue: Math.round(fv),
    wealthGain: Math.round(fv - totalInvested)
  };
}
