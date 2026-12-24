/**
 * Pure Banking & Credit Risk formulas (EMI, FOIR, LTV, Amortization, Educational Credit Risk).
 */

export function calculateEMI(principal, annualRatePct, tenureMonths) {
  const P = Number(principal);
  const annualR = Number(annualRatePct);
  const n = Number(tenureMonths);

  if (!Number.isFinite(P) || P <= 0) {
    return { valid: false, error: "Loan amount (principal) must be greater than zero." };
  }
  if (!Number.isFinite(annualR) || annualR < 0 || annualR > 40) {
    return { valid: false, error: "Annual interest rate must be between 0% and 40%." };
  }
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) {
    return { valid: false, error: "Tenure (months) must be a positive whole number." };
  }

  let emi = 0;
  if (annualR === 0) {
    emi = P / n;
  } else {
    const r = annualR / 12 / 100;
    const factor = Math.pow(1 + r, n);
    emi = (P * r * factor) / (factor - 1);
  }

  const roundedEmi = Math.round(emi * 100) / 100;
  const totalRepayment = Math.round(emi * n);
  const totalInterest = Math.max(0, Math.round(totalRepayment - P));

  return {
    valid: true,
    error: null,
    principal: Math.round(P),
    annualRatePct: annualR,
    tenureMonths: n,
    emi: roundedEmi,
    totalRepayment,
    totalInterest
  };
}

export function calculateFOIR(monthlyIncome, existingEmis, proposedEmi) {
  const inc = Number(monthlyIncome);
  const ex = Number(existingEmis || 0);
  const prop = Number(proposedEmi || 0);

  if (!Number.isFinite(inc) || inc <= 0) {
    return { valid: false, error: "Monthly income must be greater than zero." };
  }
  if (!Number.isFinite(ex) || ex < 0 || !Number.isFinite(prop) || prop < 0) {
    return { valid: false, error: "EMI obligations cannot be negative." };
  }

  const totalObligations = Math.round((ex + prop) * 100) / 100;
  const foirPct = Math.round((totalObligations / inc) * 10000) / 100;
  const remainingIncome = Math.round((inc - totalObligations) * 100) / 100;

  return {
    valid: true,
    error: null,
    monthlyIncome: inc,
    totalObligations,
    foirPct,
    remainingIncome
  };
}

export function calculateLTV(loanAmount, propertyValue) {
  const loan = Number(loanAmount);
  const prop = Number(propertyValue);

  if (!Number.isFinite(loan) || loan <= 0) {
    return { valid: false, error: "Loan amount must be greater than zero." };
  }
  if (!Number.isFinite(prop) || prop <= 0) {
    return { valid: false, error: "Property / collateral value must be greater than zero." };
  }

  const ltvPct = Math.round((loan / prop) * 10000) / 100;
  const downPayment = Math.max(0, Math.round(prop - loan));

  return {
    valid: true,
    error: null,
    loanAmount: loan,
    propertyValue: prop,
    ltvPct,
    downPayment
  };
}

export function generateAmortizationSchedule(principal, annualRatePct, tenureMonths) {
  const emiRes = calculateEMI(principal, annualRatePct, tenureMonths);
  if (!emiRes.valid) return { valid: false, error: emiRes.error, schedule: [] };

  const schedule = [];
  let balance = Number(principal);
  const r = Number(annualRatePct) / 12 / 100;
  const exactEmi =
    Number(annualRatePct) === 0
      ? balance / tenureMonths
      : (balance * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);

  for (let m = 1; m <= tenureMonths; m++) {
    const openingBalance = Math.round(balance);
    const interest = Math.round(balance * r);
    const principalPaid = m === tenureMonths ? openingBalance : Math.round(exactEmi - balance * r);
    const closingBalance = Math.max(0, openingBalance - principalPaid);
    schedule.push({
      month: m,
      openingBalance,
      emi: Math.round(principalPaid + interest),
      interest,
      principal: principalPaid,
      closingBalance
    });
    balance = Math.max(0, balance - principalPaid);
  }

  return { valid: true, error: null, schedule };
}

export function assessEducationalCreditRisk({
  monthlyIncome,
  existingEmis,
  loanAmount,
  annualRatePct,
  tenureMonths,
  propertyValue,
  creditHistory = "good",
  employmentStability = "stable",
  foirThreshold = 50,
  ltvThreshold = 80
}) {
  const emiRes = calculateEMI(loanAmount, annualRatePct, tenureMonths);
  if (!emiRes.valid) return { valid: false, error: emiRes.error };

  const foirRes = calculateFOIR(monthlyIncome, existingEmis, emiRes.emi);
  if (!foirRes.valid) return { valid: false, error: foirRes.error };

  const ltvRes =
    propertyValue && Number(propertyValue) > 0
      ? calculateLTV(loanAmount, propertyValue)
      : { valid: true, ltvPct: 0, downPayment: 0 };

  let riskPoints = 0; // 0 to 100 (higher = lower risk / stronger profile)
  const reasons = [];

  // 1. FOIR (35 pts)
  if (foirRes.foirPct <= foirThreshold - 5) {
    riskPoints += 35;
    reasons.push(`FOIR (${foirRes.foirPct}%) is comfortably below ${foirThreshold}% educational threshold.`);
  } else if (foirRes.foirPct <= foirThreshold + 5) {
    riskPoints += 20;
    reasons.push(`FOIR (${foirRes.foirPct}%) is near the ${foirThreshold}% threshold.`);
  } else {
    riskPoints += 5;
    reasons.push(`FOIR (${foirRes.foirPct}%) exceeds the ${foirThreshold}% threshold (high repayment strain).`);
  }

  // 2. LTV (25 pts)
  if (ltvRes.ltvPct === 0) {
    riskPoints += 12;
    reasons.push("Unsecured loan (no collateral LTV buffer).");
  } else if (ltvRes.ltvPct <= ltvThreshold) {
    riskPoints += 25;
    reasons.push(`LTV (${ltvRes.ltvPct}%) is within ${ltvThreshold}% collateral comfort.`);
  } else {
    riskPoints += 8;
    reasons.push(`LTV (${ltvRes.ltvPct}%) exceeds ${ltvThreshold}% norm; higher down payment reduces lender risk.`);
  }

  // 3. Credit history (25 pts)
  if (creditHistory === "strong") {
    riskPoints += 25;
    reasons.push("Strong credit repayment history.");
  } else if (creditHistory === "good") {
    riskPoints += 18;
    reasons.push("Satisfactory credit history.");
  } else {
    riskPoints += 4;
    reasons.push("Weak / past delinquency credit history increases default risk.");
  }

  // 4. Employment stability (15 pts)
  if (employmentStability === "stable") {
    riskPoints += 15;
    reasons.push("Stable income / employment tenure.");
  } else if (employmentStability === "moderate") {
    riskPoints += 9;
    reasons.push("Moderate income variability.");
  } else {
    riskPoints += 3;
    reasons.push("Short tenure or volatile income requires stronger mitigants.");
  }

  const category =
    riskPoints >= 75 ? "Lower Risk" : riskPoints >= 50 ? "Moderate Risk" : "Higher Risk";

  return {
    valid: true,
    error: null,
    emi: emiRes,
    foir: foirRes,
    ltv: ltvRes,
    riskScore: riskPoints,
    riskCategory: category,
    reasons,
    disclaimer: "Simulated educational risk model only — not an official bank credit approval decision."
  };
}
