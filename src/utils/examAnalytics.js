/**
 * Pure Mock Exam Analytics: Subject-wise, Topic-wise, and Difficulty performance.
 */

export function buildExamAnalytics(gradedResult) {
  if (!gradedResult || !gradedResult.valid) return null;

  const bySubjectMap = {};
  const byTopicMap = {};
  const byDifficultyMap = {};

  for (const row of gradedResult.breakdown) {
    if (!bySubjectMap[row.subject]) {
      bySubjectMap[row.subject] = { subject: row.subject, correct: 0, incorrect: 0, unattempted: 0, marks: 0 };
    }
    bySubjectMap[row.subject][row.status] += 1;
    bySubjectMap[row.subject].marks = Math.round((bySubjectMap[row.subject].marks + row.marks) * 100) / 100;

    if (!byTopicMap[row.topic]) {
      byTopicMap[row.topic] = { topic: row.topic, correct: 0, incorrect: 0, unattempted: 0 };
    }
    byTopicMap[row.topic][row.status] += 1;

    if (!byDifficultyMap[row.difficulty]) {
      byDifficultyMap[row.difficulty] = { difficulty: row.difficulty, correct: 0, incorrect: 0, unattempted: 0 };
    }
    byDifficultyMap[row.difficulty][row.status] += 1;
  }

  const subjectChart = Object.values(bySubjectMap).map((s) => ({
    ...s,
    attempted: s.correct + s.incorrect,
    accuracyPct: s.correct + s.incorrect > 0 ? Math.round((s.correct / (s.correct + s.incorrect)) * 100) : 0
  }));

  const weakTopics = Object.values(byTopicMap)
    .filter((t) => t.incorrect > 0 || t.correct === 0)
    .map((t) => t.topic);

  return {
    subjectChart,
    topicBreakdown: Object.values(byTopicMap),
    difficultyBreakdown: Object.values(byDifficultyMap),
    weakTopics
  };
}
