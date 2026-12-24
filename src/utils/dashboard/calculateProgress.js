/**
 * Calculates valid overall portal progress strictly from real completed learning units.
 */

export function calculateOverallProgress({
  allLabs = [],
  labProgressMap = {},
  companyCaseMap = {},
  careerFinderDone = false,
  totalCompanyCount = 26
}) {
  const totalLabsAvailable = allLabs.length;
  const completedLabIds = [];
  const attemptedLabIds = [];

  for (const lab of allLabs) {
    const p = labProgressMap?.[lab.id];
    if (!p || !p.byDifficulty) continue;
    const entries = Object.values(p.byDifficulty);
    if (entries.length > 0) {
      attemptedLabIds.push(lab.id);
      if (
        entries.some(
          (e) =>
            Number(e.attempts) > 0 &&
            e.bestScore !== null &&
            e.bestScore !== undefined &&
            e.bestScore !== "" &&
            Number.isFinite(Number(e.bestScore))
        )
      ) {
        completedLabIds.push(lab.id);
      }
    }
  }

  const completedCaseIds = Object.keys(companyCaseMap || {}).filter(
    (cid) => Number(companyCaseMap[cid]?.attempts) > 0
  );

  // Meaningful trackable units: 19 Labs + Career Finder + up to 5 sampled company cases (or total units = 25 milestone units)
  const totalUnits = totalLabsAvailable + 1 + Math.min(totalCompanyCount, 6);
  const completedUnits =
    completedLabIds.length +
    (careerFinderDone ? 1 : 0) +
    Math.min(6, completedCaseIds.length);

  const overallPct = totalUnits > 0 ? Math.min(100, Math.round((completedUnits / totalUnits) * 100)) : 0;

  return {
    overallPct,
    completedUnits,
    totalUnits,
    labsCompleted: completedLabIds.length,
    labsAttempted: attemptedLabIds.length,
    labsRemaining: Math.max(0, totalLabsAvailable - completedLabIds.length),
    totalLabsAvailable,
    completedLabIds,
    companyCasesCompleted: completedCaseIds.length
  };
}
