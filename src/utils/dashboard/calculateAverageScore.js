/**
 * Aggregates chronological valid score records across Phase 3/4 labs & Mock Exams.
 * Never invents values or treats missing scores as zeros.
 */

export function collectValidScoreRecords({ allLabs = [], labProgressMap = {}, examHistory = [] }) {
  const labLookup = {};
  for (const l of allLabs) labLookup[l.id] = l;

  const records = [];

  for (const [labId, prog] of Object.entries(labProgressMap || {})) {
    const labMeta = labLookup[labId];
    const hist = Array.isArray(prog?.history) ? prog.history : [];
    for (const h of hist) {
      if (h?.score === null || h?.score === undefined || h?.score === "") continue;
      const num = Number(h.score);
      if (!Number.isFinite(num) || num < 0 || num > 100 || !h?.completedAt) continue;
      records.push({
        id: `${labId}-${h.completedAt}-${h.difficulty}`,
        labId,
        labName: labMeta?.title || prog?.labName || labId,
        deptId: labMeta?.deptId || "general",
        difficulty: h.difficulty || "easy",
        score: Math.round(num),
        accuracy: Number.isFinite(Number(h.accuracy)) ? Math.round(Number(h.accuracy)) : null,
        dateIso: h.completedAt
      });
    }
  }

  // Deduplicate if mock exam also exists inside labProgressMap vs examHistory
  for (const ex of examHistory || []) {
    if (ex?.normalizedPct === null || ex?.normalizedPct === undefined || ex?.normalizedPct === "") continue;
    const score = Number(ex.normalizedPct);
    if (!Number.isFinite(score) || !ex?.submittedAt) continue;
    const alreadyInLab = records.some(
      (r) => r.labId === "government-mock-exam" && Math.abs(new Date(r.dateIso) - new Date(ex.submittedAt)) < 5000
    );
    if (!alreadyInLab) {
      records.push({
        id: ex.attemptId || `exam-${ex.submittedAt}`,
        labId: "government-mock-exam",
        labName: ex.examName || "Mock Exam Room",
        deptId: "government",
        difficulty: "medium",
        score: Math.max(0, Math.min(100, Math.round(score))),
        accuracy: Number.isFinite(Number(ex.accuracyPct)) ? Math.round(Number(ex.accuracyPct)) : null,
        dateIso: ex.submittedAt
      });
    }
  }

  records.sort((a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime());
  return records;
}

export function calculateAverageScore(records = []) {
  const valid = records.filter(
    (r) => r.score !== null && r.score !== undefined && r.score !== "" && Number.isFinite(Number(r.score))
  );
  if (valid.length === 0) {
    return { count: 0, averageScore: null, bestScore: null, latestScore: null };
  }
  const scores = valid.map((r) => Number(r.score));
  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const best = Math.max(...scores);
  const latest = scores[scores.length - 1];
  return { count: valid.length, averageScore: avg, bestScore: best, latestScore: latest };
}

export function filterRecordsByRangeAndCategory(records = [], dateRange = "all", category = "all", nowMs = Date.now()) {
  const daysMap = { "7d": 7, "30d": 30, "90d": 90 };
  const days = daysMap[dateRange];
  const cutoff = days ? nowMs - days * 86400000 : null;

  return records.filter((r) => {
    if (category !== "all" && r.deptId !== category) return false;
    if (cutoff && new Date(r.dateIso).getTime() < cutoff) return false;
    return true;
  });
}
