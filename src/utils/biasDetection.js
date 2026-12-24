/**
 * Pure educational fairness & bias detection utility for HR screening text.
 */

export function detectScreeningBias(text, biasRules = []) {
  const input = String(text || "").trim();
  if (!input) {
    return { valid: true, flaggedCount: 0, findings: [] };
  }
  const lower = input.toLowerCase();
  const findings = [];

  for (const rule of biasRules) {
    const matched = (rule.keywords || []).filter((kw) => lower.includes(kw.toLowerCase()));
    if (matched.length > 0) {
      findings.push({
        ruleId: rule.id,
        category: rule.category,
        matchedTerms: matched,
        reason: rule.reason,
        fairnessIssue: rule.fairnessIssue,
        neutralAlternative: rule.neutralAlternative
      });
    }
  }

  return {
    valid: true,
    flaggedCount: findings.length,
    findings
  };
}
