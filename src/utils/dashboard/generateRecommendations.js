/**
 * Transparent weighted career recommendation & Next Recommended Lab selector.
 * Never invents new roles or estimated lab completion times.
 */

const DEFAULT_WEIGHTS = {
  careerFinderMatch: 0.4,
  departmentPerf: 0.25,
  completedLabs: 0.2,
  studentInterest: 0.15
};

const ROLE_DEPT_TO_CORE = {
  accounting: "accounting",
  taxation: "accounting",
  auditing: "accounting",
  banking: "banking",
  hr: "corporate",
  marketing: "corporate",
  management: "corporate",
  government: "government",
  fintech: "tech",
  entrepreneurship: "corporate",
  logistics: "corporate"
};

export function generateCareerRecommendations({
  roles = [],
  allLabs = [],
  departmentStrength = [],
  completedLabIds = [],
  savedRoleIds = [],
  careerFinderResult = null,
  weights = DEFAULT_WEIGHTS
}) {
  if (!Array.isArray(roles) || roles.length === 0) return [];

  const cfMatches = {};
  for (const r of careerFinderResult?.topRoles || []) {
    cfMatches[r.id] = Number(r.matchPct) || 0;
  }

  const deptScoreMap = {};
  for (const d of departmentStrength) {
    deptScoreMap[d.deptId] = d.averageScore ?? 0;
  }

  const hasFinder = Boolean(careerFinderResult);
  const completedSet = new Set(completedLabIds);
  const savedSet = new Set(savedRoleIds);

  const scored = roles.map((role) => {
    const coreDept = ROLE_DEPT_TO_CORE[role.deptId] || "accounting";
    const matchingLabs = allLabs.filter((l) => l.deptId === coreDept);
    const doneInDept = matchingLabs.filter((l) => completedSet.has(l.id)).length;
    const labRatioPct = matchingLabs.length > 0 ? Math.round((doneInDept / matchingLabs.length) * 100) : 0;

    const cfScore = cfMatches[role.id] ?? 0;
    const deptPerf = deptScoreMap[coreDept] ?? 0;
    const interestBoost = savedSet.has(role.id) ? 100 : 0;

    const readinessScore = Math.round(
      cfScore * weights.careerFinderMatch +
        deptPerf * weights.departmentPerf +
        labRatioPct * weights.completedLabs +
        interestBoost * weights.studentInterest
    );

    const nextLab = matchingLabs.find((l) => !completedSet.has(l.id)) || matchingLabs[0] || null;

    return {
      role,
      coreDeptId: coreDept,
      readinessScore,
      labCompletionPct: labRatioPct,
      recommendedLab: nextLab,
      limitedData: !hasFinder && deptPerf === 0 && doneInDept === 0
    };
  });

  // Prioritize roles with real signal (saved, finder matched, or lab activity), falling back gracefully
  scored.sort((a, b) => b.readinessScore - a.readinessScore || a.role.id.localeCompare(b.role.id));
  return scored.slice(0, 4);
}

export function selectNextRecommendedLab({
  allLabs = [],
  completedLabIds = [],
  weakTopics = [],
  recommendations = [],
  labProgressMap = {}
}) {
  if (!Array.isArray(allLabs) || allLabs.length === 0) return null;

  // 1. Weak topic lab needing revision
  if (weakTopics.length > 0) {
    const wLab = allLabs.find((l) => l.id === weakTopics[0].labId);
    if (wLab) {
      return {
        lab: wLab,
        reason: `Strengthen "${wLab.title}" (current average: ${weakTopics[0].averageScore}%).`,
        currentProgress: labProgressMap[wLab.id]?.byDifficulty?.easy?.bestScore ?? null
      };
    }
  }

  // 2. Incomplete lab aligned with top recommended career path
  const completedSet = new Set(completedLabIds);
  if (recommendations.length > 0 && recommendations[0].readinessScore > 0) {
    const careerLab = recommendations[0].recommendedLab;
    if (careerLab && !completedSet.has(careerLab.id)) {
      return {
        lab: careerLab,
        reason: `Recommended next hands-on lab for ${recommendations[0].role.title}.`,
        currentProgress: null
      };
    }
  }

  // 3. First incomplete lab across catalogue
  const firstOpen = allLabs.find((l) => !completedSet.has(l.id)) || allLabs[0];
  return {
    lab: firstOpen,
    reason: completedSet.has(firstOpen.id)
      ? "All catalogue labs attempted — revisit at Medium or Hard difficulty."
      : "Start this practical simulation to build hands-on commerce experience.",
    currentProgress: labProgressMap[firstOpen.id]?.byDifficulty?.easy?.bestScore ?? null
  };
}
