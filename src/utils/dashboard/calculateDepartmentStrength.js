/**
 * Analyzes per-department performance strength using configurable thresholds.
 */

export const CORE_DEPARTMENTS = [
  { id: "accounting", name: "Accounting & Finance", shortName: "Accounting" },
  { id: "banking", name: "Banking & Insurance", shortName: "Banking" },
  { id: "corporate", name: "Corporate & Management", shortName: "Corporate" },
  { id: "government", name: "Government Sector", shortName: "Government" },
  { id: "tech", name: "Technology & Modern Roles", shortName: "Tech Roles" }
];

export function calculateDepartmentStrength(
  scoreRecords = [],
  allLabs = [],
  thresholds = { strongMin: 75, developingMin: 50, minAttemptsForDefinitiveLabel: 1 }
) {
  const byDept = CORE_DEPARTMENTS.map((dept) => {
    const deptLabs = allLabs.filter((l) => l.deptId === dept.id);
    const deptRecords = scoreRecords.filter((r) => r.deptId === dept.id);
    const uniqueAttempted = new Set(deptRecords.map((r) => r.labId)).size;

    if (deptRecords.length < (thresholds.minAttemptsForDefinitiveLabel || 1)) {
      return {
        deptId: dept.id,
        name: dept.name,
        shortName: dept.shortName,
        totalLabsInDept: deptLabs.length,
        labsCompleted: 0,
        attemptsCount: 0,
        averageScore: null,
        bestScore: null,
        classification: "Not Enough Data",
        trendDelta: 0
      };
    }

    const avg = Math.round(deptRecords.reduce((s, r) => s + r.score, 0) / deptRecords.length);
    const best = Math.max(...deptRecords.map((r) => r.score));
    const latest = deptRecords[deptRecords.length - 1].score;
    const prev = deptRecords.length >= 2 ? deptRecords[deptRecords.length - 2].score : latest;

    let classification = "Needs Practice";
    if (avg >= thresholds.strongMin) classification = "Strong";
    else if (avg >= thresholds.developingMin) classification = "Developing";

    return {
      deptId: dept.id,
      name: dept.name,
      shortName: dept.shortName,
      totalLabsInDept: deptLabs.length,
      labsCompleted: uniqueAttempted,
      attemptsCount: deptRecords.length,
      averageScore: avg,
      bestScore: best,
      classification,
      trendDelta: latest - prev
    };
  });

  const assessed = byDept.filter((d) => d.averageScore !== null);
  let strongest = null;
  let needsFocus = null;
  if (assessed.length > 0) {
    strongest = [...assessed].sort((a, b) => b.averageScore - a.averageScore)[0];
    needsFocus = [...assessed].sort((a, b) => a.averageScore - b.averageScore)[0];
  }

  let insight = "Not enough learning activity across departments yet. Complete a practice lab to unlock strength analytics.";
  if (strongest && needsFocus && strongest.deptId !== needsFocus.deptId && needsFocus.averageScore < thresholds.strongMin) {
    insight = `Your strongest area is ${strongest.name} (${strongest.averageScore}% avg). ${needsFocus.name} shows room to grow (${needsFocus.averageScore}% avg) — try another lab in that track.`;
  } else if (strongest) {
    insight = `Strong momentum in ${strongest.name} (${strongest.averageScore}% avg across ${strongest.attemptsCount} attempt(s)).`;
  }

  return { departments: byDept, strongest, needsFocus, insight };
}
