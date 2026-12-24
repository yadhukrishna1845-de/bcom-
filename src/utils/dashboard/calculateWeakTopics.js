/**
 * Detects topics needing additional practice from lab history, hint usage, and low scores.
 */

export function calculateWeakTopics({
  scoreRecords = [],
  allLabs = [],
  labProgressMap = {},
  scoreThreshold = 65
}) {
  const byLab = {};
  for (const r of scoreRecords) {
    if (!byLab[r.labId]) {
      byLab[r.labId] = {
        labId: r.labId,
        labName: r.labName,
        deptId: r.deptId,
        scores: [],
        hintsTotal: 0
      };
    }
    byLab[r.labId].scores.push(r.score);
  }

  for (const [labId, prog] of Object.entries(labProgressMap || {})) {
    if (!byLab[labId]) continue;
    const hist = Array.isArray(prog?.history) ? prog.history : [];
    byLab[labId].hintsTotal = hist.reduce((s, h) => s + (Number(h?.hintsUsed) || 0), 0);
  }

  const weakList = [];
  for (const item of Object.values(byLab)) {
    const avg = Math.round(item.scores.reduce((s, v) => s + v, 0) / item.scores.length);
    const latest = item.scores[item.scores.length - 1];
    const hasHighHints = item.hintsTotal >= item.scores.length * 2;
    if (avg < scoreThreshold || latest < 55 || hasHighHints) {
      const labMeta = allLabs.find((l) => l.id === item.labId);
      weakList.push({
        labId: item.labId,
        topicName: item.labName,
        deptId: item.deptId,
        latestScore: latest,
        averageScore: avg,
        attempts: item.scores.length,
        suggestedAction:
          avg < 50
            ? "Revise core rules & formulas in the Quick Refresher before re-attempting."
            : hasHighHints
            ? "Re-attempt without unlocking multiple hints to build speed & independence."
            : "Review step explanations and practise Medium/Hard scenarios.",
        path: `/labs/${item.labId}`,
        estimatedMinutes: labMeta?.estimatedMinutes || null
      });
    }
  }

  weakList.sort((a, b) => a.averageScore - b.averageScore);
  return weakList;
}
