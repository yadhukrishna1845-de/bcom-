/**
 * Pure Government Finance, CAG-Style Audit Rubric, PSU Variance, and Commercial Tax Reconciliation utilities.
 */

export function evaluateGovernmentAuditDraft(auditCase, draft) {
  if (!auditCase || !draft) {
    return { valid: false, error: "Audit case and report fields are required." };
  }
  const fields = ["criteria", "condition", "cause", "effect", "recommendation"];
  const empty = fields.filter((f) => String(draft[f] || "").trim().length < 8);
  if (empty.length > 0) {
    return {
      valid: false,
      error: `Complete all five audit observation sections (at least 8 characters each). Missing: ${empty.join(", ")}.`
    };
  }

  let matchedElements = 0;
  const elementFeedback = fields.map((f) => {
    const kws = auditCase[`${f}Keywords`] || [];
    const text = String(draft[f]).toLowerCase();
    const hits = kws.filter((kw) => text.includes(kw.toLowerCase()));
    const ok = kws.length === 0 || hits.length >= 1;
    if (ok) matchedElements += 1;
    return { field: f, ok, hits, expectedCount: kws.length };
  });

  const scorePct = Math.round((matchedElements / fields.length) * 100);
  return {
    valid: true,
    error: null,
    matchedElements,
    totalElements: fields.length,
    scorePct,
    elementFeedback
  };
}

export function calculatePsuVariance(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, error: "No PSU budget lines provided." };
  }
  const rows = [];
  for (const item of items) {
    const b = Number(item.budget);
    const a = Number(item.actual);
    if (!Number.isFinite(b) || b <= 0 || !Number.isFinite(a) || a < 0) {
      return { valid: false, error: `Invalid budget or actual value for ${item.line}.` };
    }
    const variance = Math.round((a - b) * 100) / 100;
    const variancePct = Math.round(((variance / b) * 100) * 10) / 10;
    const isFavourable = item.nature === "revenue" ? variance >= 0 : variance <= 0;
    rows.push({
      ...item,
      variance,
      variancePct,
      status: variance === 0 ? "On Target" : isFavourable ? "Favourable (F)" : "Unfavourable (A)"
    });
  }
  return { valid: true, error: null, rows };
}

export function reconcileCommercialTaxCase(taxCase) {
  if (!taxCase) return { valid: false, error: "Tax case missing." };
  const salesGap = Math.max(0, Number(taxCase.verifiedInvoicesSales) - Number(taxCase.reportedSales));
  const outputTaxShortfall = Math.round((salesGap * Number(taxCase.gstRatePct)) / 100);
  const itcExcessClaimed = Math.max(0, Number(taxCase.reportedITC) - Number(taxCase.eligibleITC));
  const totalTaxDiscrepancy = outputTaxShortfall + itcExcessClaimed;
  return {
    valid: true,
    salesGap,
    outputTaxShortfall,
    itcExcessClaimed,
    totalTaxDiscrepancy
  };
}
