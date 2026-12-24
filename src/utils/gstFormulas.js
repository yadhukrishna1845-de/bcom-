export const VALID_GST_RATES = [0, 5, 12, 18, 28];

export function calculateGST({
  taxableValue,
  rate,
  sellerState,
  buyerState,
  isInclusive = false,
  inputCredit = 0
}) {
  const valNum = Number(taxableValue);
  const rateNum = Number(rate);
  const itcNum = Number(inputCredit || 0);

  if (taxableValue === "" || taxableValue === null || taxableValue === undefined || !Number.isFinite(valNum) || valNum < 0) {
    return { valid: false, error: "Taxable / invoice value must be a non-negative number." };
  }
  if (!VALID_GST_RATES.includes(rateNum)) {
    return { valid: false, error: `Invalid GST rate (${rate}). Select 0%, 5%, 12%, 18%, or 28%.` };
  }
  if (!Number.isFinite(itcNum) || itcNum < 0) {
    return { valid: false, error: "Input Tax Credit cannot be negative." };
  }
  const sState = String(sellerState || "").trim();
  const bState = String(buyerState || "").trim();
  if (!sState || !bState) {
    return { valid: false, error: "Both seller state and buyer state are required." };
  }

  let baseTaxable = valNum;
  let gstAmount = 0;
  let invoiceTotal = 0;

  if (isInclusive) {
    baseTaxable = Math.round((valNum / (1 + rateNum / 100)) * 100) / 100;
    gstAmount = Math.round((valNum - baseTaxable) * 100) / 100;
    invoiceTotal = Math.round(valNum * 100) / 100;
  } else {
    baseTaxable = Math.round(valNum * 100) / 100;
    gstAmount = Math.round(((baseTaxable * rateNum) / 100) * 100) / 100;
    invoiceTotal = Math.round((baseTaxable + gstAmount) * 100) / 100;
  }

  const isIntraState = sState.toLowerCase() === bState.toLowerCase();
  const cgst = isIntraState ? Math.round((gstAmount / 2) * 100) / 100 : 0;
  const sgst = isIntraState ? Math.round((gstAmount / 2) * 100) / 100 : 0;
  const igst = isIntraState ? 0 : gstAmount;

  const itcExceedsLiability = itcNum > gstAmount;
  const eligibleItcApplied = Math.min(gstAmount, Math.round(itcNum * 100) / 100);
  const netPayable = Math.round(Math.max(0, gstAmount - eligibleItcApplied) * 100) / 100;
  const excessItcCarryForward = Math.round(Math.max(0, itcNum - gstAmount) * 100) / 100;

  return {
    valid: true,
    error: null,
    supplyType: isIntraState ? "Intra-State (CGST + SGST)" : "Inter-State (IGST)",
    isIntraState,
    baseTaxable,
    rate: rateNum,
    gstAmount,
    cgst,
    sgst,
    igst,
    invoiceTotal,
    inputCreditEntered: Math.round(itcNum * 100) / 100,
    eligibleItcApplied,
    netPayable,
    itcExceedsLiability,
    excessItcCarryForward
  };
}
