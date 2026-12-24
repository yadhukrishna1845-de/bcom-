/**
 * Evaluates all 19 achievement definitions transparently from real user activity.
 * Never awards duplicate badges or passive-page-visit badges.
 */

export function evaluateAchievements({
  definitions = [],
  scoreRecords = [],
  completedLabIds = [],
  savedRoleIds = [],
  careerFinderDone = false,
  activities = [],
  streak = { currentStreak: 0, longestStreak: 0 },
  storedBadges = []
}) {
  const storedMap = {};
  for (const b of storedBadges || []) storedMap[b.id] = b.unlockedAt;

  const completedSet = new Set(completedLabIds);
  const distinctDeptsEngaged = new Set(scoreRecords.map((r) => r.deptId).filter(Boolean));
  const bestScore = scoreRecords.length > 0 ? Math.max(...scoreRecords.map((r) => r.score)) : 0;
  const maxStreak = Math.max(Number(streak.currentStreak) || 0, Number(streak.longestStreak) || 0);

  const accountingLabsDone = scoreRecords.filter((r) => r.deptId === "accounting").length;
  const financeActivitiesCount = scoreRecords.filter(
    (r) => r.deptId === "accounting" || r.deptId === "banking" || r.labId === "tech-three-statement-model"
  ).length;
  const bankingLabsDone = scoreRecords.filter((r) => r.deptId === "banking").length;
  const meaningfulActivityCount = Math.max(activities.length, scoreRecords.length + (careerFinderDone ? 1 : 0));

  const metricForBadge = (id) => {
    switch (id) {
      case "first-step":
        return completedSet.size;
      case "curious-learner":
        return distinctDeptsEngaged.size;
      case "career-explorer":
        return careerFinderDone ? 1 : 0;
      case "accounting-starter":
        return accountingLabsDone;
      case "finance-explorer":
        return financeActivitiesCount;
      case "banking-beginner":
        return bankingLabsDone;
      case "audit-investigator":
        return completedSet.has("accounting-audit-challenge") || completedSet.has("government-finance-audit") ? 1 : 0;
      case "tax-learner":
        return completedSet.has("accounting-tax-workbench") || completedSet.has("government-finance-audit") ? 1 : 0;
      case "rising-star":
      case "high-achiever":
      case "perfect-attempt":
        return bestScore;
      case "consistent-learner":
        return scoreRecords.length;
      case "career-planner":
        return savedRoleIds.length;
      case "business-analyst":
        return completedSet.has("tech-kpi-dashboard") ? 1 : 0;
      case "digital-finance-explorer":
        return completedSet.has("tech-sap-fico-p2p") ? 1 : 0;
      case "financial-modeller":
        return completedSet.has("tech-three-statement-model") ? 1 : 0;
      case "three-day-streak":
      case "seven-day-streak":
        return maxStreak;
      case "dedicated-learner":
        return meaningfulActivityCount;
      default:
        return 0;
    }
  };

  const newlyUnlocked = [];
  const badges = definitions.map((def) => {
    const current = metricForBadge(def.id);
    const unlockedNow = current >= def.target;
    const previouslyUnlocked = Boolean(storedMap[def.id]);
    const unlocked = unlockedNow || previouslyUnlocked;

    if (unlockedNow && !previouslyUnlocked) {
      newlyUnlocked.push(def.id);
    }

    return {
      ...def,
      unlocked,
      unlockedAt: storedMap[def.id] || null,
      currentValue: Math.min(current, def.target),
      progressPct: def.target > 0 ? Math.min(100, Math.round((current / def.target) * 100)) : 0
    };
  });

  return {
    badges,
    newlyUnlocked,
    earnedCount: badges.filter((b) => b.unlocked).length,
    totalCount: badges.length
  };
}
