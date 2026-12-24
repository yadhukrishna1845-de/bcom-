/**
 * Pure Government Mock Exam scoring & timestamp-derived deadline engine.
 */

export function getRemainingSeconds(deadlineTimestampMs, nowMs = Date.now()) {
  const end = Number(deadlineTimestampMs);
  if (!Number.isFinite(end)) return 0;
  return Math.max(0, Math.ceil((end - Number(nowMs)) / 1000));
}

export function getQuestionsForExam(examConfig, allQuestions = [], difficulty = "all") {
  if (!examConfig) return [];
  const allowedSubjects = new Set((examConfig.sections || []).map((s) => s.subject));
  let filtered = allQuestions.filter(
    (q) =>
      (!q.examIds || q.examIds.includes(examConfig.id)) &&
      (allowedSubjects.size === 0 || allowedSubjects.has(q.subject))
  );
  if (difficulty && difficulty !== "all") {
    const byDiff = filtered.filter((q) => q.difficulty === difficulty);
    if (byDiff.length >= 4) filtered = byDiff;
  }
  return filtered;
}

export function gradeExamAttempt({ examConfig, questions, answers = {}, attemptStatus = "in_progress" }) {
  if (!examConfig || !Array.isArray(questions) || questions.length === 0) {
    return { valid: false, error: "Invalid exam configuration or empty question set." };
  }
  if (attemptStatus === "submitted") {
    return { valid: false, error: "This attempt has already been submitted and locked." };
  }

  const pos = Number(examConfig.positiveMarks) || 1;
  const neg = Number(examConfig.negativeMarks) || 0;
  const unatt = Number(examConfig.unattemptedMarks) || 0;

  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const breakdown = questions.map((q) => {
    const chosen = answers[q.id];
    const hasAnswer = chosen !== undefined && chosen !== null && chosen !== "";
    if (!hasAnswer) {
      unattemptedCount += 1;
      return { questionId: q.id, subject: q.subject, topic: q.topic, difficulty: q.difficulty, status: "unattempted", marks: unatt, chosen: null, correctIndex: q.correctIndex };
    }
    if (Number(chosen) === Number(q.correctIndex)) {
      correctCount += 1;
      return { questionId: q.id, subject: q.subject, topic: q.topic, difficulty: q.difficulty, status: "correct", marks: pos, chosen: Number(chosen), correctIndex: q.correctIndex };
    }
    incorrectCount += 1;
    return { questionId: q.id, subject: q.subject, topic: q.topic, difficulty: q.difficulty, status: "incorrect", marks: -neg, chosen: Number(chosen), correctIndex: q.correctIndex };
  });

  const correctMarks = Math.round(correctCount * pos * 100) / 100;
  const negativeMarksDeducted = Math.round(incorrectCount * neg * 100) / 100;
  const netScore = Math.round((correctMarks - negativeMarksDeducted) * 100) / 100;
  const maxMarks = Math.round(questions.length * pos * 100) / 100;
  const attempted = correctCount + incorrectCount;
  const accuracyPct = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
  const normalizedPct = maxMarks > 0 ? Math.max(0, Math.min(100, Math.round((netScore / maxMarks) * 100))) : 0;

  return {
    valid: true,
    error: null,
    totalQuestions: questions.length,
    attempted,
    correctCount,
    incorrectCount,
    unattemptedCount,
    correctMarks,
    negativeMarksDeducted,
    netScore,
    maxMarks,
    accuracyPct,
    normalizedPct,
    breakdown
  };
}
