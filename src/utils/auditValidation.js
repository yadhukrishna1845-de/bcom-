/**
 * Pure Audit Error-Spotting evaluation utility with partial scoring.
 */

export function evaluateAuditResponse(auditCase, response) {
  if (!auditCase || !response) {
    return { valid: false, error: "Audit case and response are required." };
  }
  const statusPicked = String(response.status || "").trim();
  const categoryPicked = String(response.category || "").trim();
  const accountPicked = String(response.affectedAccount || "").trim();
  const treatmentText = String(response.correctedTreatment || "").trim().toLowerCase();

  if (!statusPicked) {
    return { valid: false, error: `Case ${auditCase.id}: Select whether the entry is Correct, Incorrect, Incomplete, or Requires further investigation.` };
  }
  if (!categoryPicked) {
    return { valid: false, error: `Case ${auditCase.id}: Select an audit issue category.` };
  }

  let points = 0;
  const maxPoints = 4;

  const statusOk = statusPicked === auditCase.expectedStatus;
  if (statusOk) points += 1.5;

  const categoryOk = categoryPicked === auditCase.errorCategory;
  if (categoryOk) points += 1.5;

  const accountOk = !auditCase.affectedAccount || accountPicked === auditCase.affectedAccount;
  if (accountPicked && accountOk) points += 0.5;
  else if (!auditCase.affectedAccount && statusOk) points += 0.5;

  const keywords = auditCase.treatmentKeywords || [];
  const keywordHits = keywords.filter((kw) => treatmentText.includes(kw.toLowerCase())).length;
  const treatmentOk = keywords.length === 0 || keywordHits >= Math.min(1, keywords.length);
  if (treatmentText.length >= 8 && treatmentOk) points += 0.5;

  const scoreRatio = Math.min(1, points / maxPoints);

  return {
    valid: true,
    error: null,
    caseId: auditCase.id,
    statusOk,
    categoryOk,
    accountOk,
    treatmentOk,
    scoreRatio,
    isFullyCorrect: statusOk && categoryOk
  };
}
