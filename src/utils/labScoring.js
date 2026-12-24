export const DEFAULT_HINT_PENALTIES = [5, 10, 15];

export function calculateHintPenalty(hintsUsedCount, penalties = DEFAULT_HINT_PENALTIES) {
  const count = Math.max(0, Math.min(penalties.length, Math.floor(Number(hintsUsedCount) || 0)));
  let sum = 0;
  for (let i = 0; i < count; i++) {
    sum += Number(penalties[i]) || 0;
  }
  return sum;
}

export function getPerformanceRating(score) {
  const s = Number(score) || 0;
  if (s >= 90) return "Excellent";
  if (s >= 75) return "Very Good";
  if (s >= 60) return "Good";
  if (s >= 40) return "Needs Improvement";
  return "Beginner";
}

export function computeLabScore({
  baseScore = 100,
  correctCount = 0,
  totalCount = 1,
  earnedRatio = null,
  hintsUsed = 0,
  mistakePenalty = 0,
  hintPenalties = DEFAULT_HINT_PENALTIES
}) {
  const safeBase = Math.max(1, Number(baseScore) || 100);
  const safeTotal = Math.max(1, Number(totalCount) || 1);
  const ratio =
    earnedRatio !== null && earnedRatio !== undefined
      ? Math.max(0, Math.min(1, Number(earnedRatio) || 0))
      : Math.max(0, Math.min(1, (Number(correctCount) || 0) / safeTotal));

  const accuracyPct = Math.round(ratio * 100);
  const rawEarned = Math.round(safeBase * ratio);
  const hintPenalty = calculateHintPenalty(hintsUsed, hintPenalties);
  const cleanMistakePenalty = Math.max(0, Math.round(Number(mistakePenalty) || 0));
  const finalScore = Math.max(0, Math.min(safeBase, rawEarned - hintPenalty - cleanMistakePenalty));

  return {
    baseScore: safeBase,
    rawEarned,
    hintPenalty,
    mistakePenalty: cleanMistakePenalty,
    finalScore,
    accuracyPct,
    correctCount: Math.max(0, Number(correctCount) || 0),
    incorrectCount: Math.max(0, safeTotal - (Number(correctCount) || 0)),
    totalCount: safeTotal,
    hintsUsed: Math.max(0, Math.floor(Number(hintsUsed) || 0)),
    rating: getPerformanceRating(finalScore)
  };
}
