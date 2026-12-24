/**
 * Pure consultative sales objection & pitch scoring utility.
 */

export function evaluateSalesResponses(scenarios, selections) {
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    return { valid: false, error: "No sales scenarios provided." };
  }
  const missing = scenarios.filter((s) => !selections[s.id]);
  if (missing.length > 0) {
    return { valid: false, error: `Select a response for all ${scenarios.length} customer scenarios (${missing.length} remaining).` };
  }

  let totalScore = 0;
  let ethicalCount = 0;
  const details = scenarios.map((s) => {
    const chosenId = selections[s.id];
    const opt = s.options.find((o) => o.id === chosenId);
    const best = [...s.options].sort((a, b) => b.score - a.score)[0];
    const score = opt ? opt.score : 0;
    if (opt?.ethical) ethicalCount += 1;
    totalScore += score;
    return {
      scenarioId: s.id,
      chosenId,
      score,
      ethical: Boolean(opt?.ethical),
      feedback: opt?.feedback || "",
      bestResponse: best?.text || ""
    };
  });

  const avgScore = Math.round(totalScore / scenarios.length);
  return {
    valid: true,
    error: null,
    avgScore,
    ethicalPct: Math.round((ethicalCount / scenarios.length) * 100),
    details
  };
}
