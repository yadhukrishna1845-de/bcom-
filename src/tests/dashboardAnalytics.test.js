import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { calculateOverallProgress } from "../utils/dashboard/calculateProgress.js";
import { calculateAverageScore, collectValidScoreRecords, filterRecordsByRangeAndCategory } from "../utils/dashboard/calculateAverageScore.js";
import { calculateDepartmentStrength } from "../utils/dashboard/calculateDepartmentStrength.js";
import { calculateWeakTopics } from "../utils/dashboard/calculateWeakTopics.js";
import { calculateLearningStreak } from "../utils/dashboard/calculateLearningStreak.js";
import { generateCareerRecommendations, selectNextRecommendedLab } from "../utils/dashboard/generateRecommendations.js";
import { evaluateAchievements } from "../utils/dashboard/calculateAchievements.js";
import {
  getDashboardData,
  recordActivity,
  resetDashboardAnalytics,
  saveDashboardData,
  syncUnlockedAchievements
} from "../services/dashboardStorage.js";

const require = createRequire(import.meta.url);
const labsData = require("../data/labs.json");
const rolesData = require("../data/roles.json");
const badgeDefs = require("../data/achievementDefinitions.json");

test("calculateOverallProgress & collectValidScoreRecords exclude missing/invalid scores", () => {
  const labProgressMap = {
    "accounting-journal-ledger": {
      labId: "accounting-journal-ledger",
      byDifficulty: { easy: { attempts: 1, bestScore: 88, latestScore: 88 } },
      history: [
        { difficulty: "easy", score: 88, accuracy: 90, completedAt: "2026-12-14T10:00:00.000Z" },
        { difficulty: "medium", score: null, completedAt: "2026-12-14T11:00:00.000Z" } // invalid score excluded
      ]
    }
  };
  const prog = calculateOverallProgress({ allLabs: labsData, labProgressMap, careerFinderDone: true });
  assert.equal(prog.labsCompleted, 1);
  assert.ok(prog.overallPct > 0);

  const recs = collectValidScoreRecords({ allLabs: labsData, labProgressMap });
  assert.equal(recs.length, 1);
  const avg = calculateAverageScore(recs);
  assert.equal(avg.averageScore, 88);
  assert.equal(avg.bestScore, 88);

  const emptyAvg = calculateAverageScore([]);
  assert.equal(emptyAvg.averageScore, null);
});

test("filterRecordsByRangeAndCategory & calculateDepartmentStrength handle date filters and thresholds", () => {
  const now = new Date("2026-12-15T12:00:00.000Z").getTime();
  const records = [
    { labId: "accounting-journal-ledger", labName: "Journal", deptId: "accounting", score: 82, dateIso: "2026-12-14T10:00:00.000Z" },
    { labId: "banking-loan-credit-risk", labName: "Loan EMI", deptId: "banking", score: 42, dateIso: "2026-10-01T10:00:00.000Z" }
  ];
  const last7 = filterRecordsByRangeAndCategory(records, "7d", "all", now);
  assert.equal(last7.length, 1);

  const strength = calculateDepartmentStrength(records, labsData);
  const acc = strength.departments.find((d) => d.deptId === "accounting");
  const bnk = strength.departments.find((d) => d.deptId === "banking");
  const corp = strength.departments.find((d) => d.deptId === "corporate");
  assert.equal(acc.classification, "Strong");
  assert.equal(bnk.classification, "Needs Practice");
  assert.equal(corp.classification, "Not Enough Data");
});

test("calculateLearningStreak computes consecutive active days correctly across breaks", () => {
  const today = new Date("2026-12-15T12:00:00+05:30");
  const streak = calculateLearningStreak(
    [
      "2026-12-10T09:00:00+05:30",
      "2026-12-13T09:00:00+05:30",
      "2026-12-14T14:00:00+05:30",
      "2026-12-15T10:00:00+05:30"
    ],
    today
  );
  assert.equal(streak.currentStreak, 3);
  assert.equal(streak.longestStreak, 3);

  const broken = calculateLearningStreak(["2026-12-01T10:00:00+05:30"], today);
  assert.equal(broken.currentStreak, 0);
  assert.equal(broken.longestStreak, 1);
});

test("calculateWeakTopics, recommendations, and achievements evaluate deterministically without duplicates", () => {
  const records = [
    { labId: "accounting-audit-challenge", labName: "Audit Challenge", deptId: "accounting", score: 45, dateIso: "2026-12-14T10:00:00Z" },
    { labId: "accounting-journal-ledger", labName: "Journal", deptId: "accounting", score: 95, dateIso: "2026-12-15T10:00:00Z" }
  ];
  const weak = calculateWeakTopics({ scoreRecords: records, allLabs: labsData });
  assert.equal(weak.length, 1);
  assert.equal(weak[0].labId, "accounting-audit-challenge");

  const nextLab = selectNextRecommendedLab({
    allLabs: labsData,
    completedLabIds: ["accounting-audit-challenge", "accounting-journal-ledger"],
    weakTopics: weak,
    recommendations: []
  });
  assert.equal(nextLab.lab.id, "accounting-audit-challenge");

  const recs = generateCareerRecommendations({
    roles: rolesData,
    allLabs: labsData,
    departmentStrength: [{ deptId: "accounting", averageScore: 70 }],
    completedLabIds: ["accounting-journal-ledger"],
    savedRoleIds: ["accountant"],
    careerFinderResult: { topRoles: [{ id: "accountant", matchPct: 92 }] }
  });
  assert.equal(recs[0].role.id, "accountant");

  const badges = evaluateAchievements({
    definitions: badgeDefs,
    scoreRecords: records,
    completedLabIds: ["accounting-audit-challenge", "accounting-journal-ledger"],
    savedRoleIds: ["accountant"],
    careerFinderDone: true,
    activities: [],
    streak: { currentStreak: 3, longestStreak: 3 },
    storedBadges: [{ id: "first-step", unlockedAt: "2026-12-14T10:00:00Z" }]
  });
  // first-step already stored -> must NOT appear in newlyUnlocked again
  assert.ok(!badges.newlyUnlocked.includes("first-step"));
  assert.ok(badges.newlyUnlocked.includes("high-achiever"));
  assert.ok(badges.newlyUnlocked.includes("three-day-streak"));
});

test("dashboardStorage safely handles fallback memory mode and reset scoping", () => {
  resetDashboardAnalytics();
  const s1 = recordActivity({ type: "lab_completed", entityId: "accounting-journal-ledger", title: "Journal Lab", score: 90 });
  assert.equal(s1.activities.length, 1);
  syncUnlockedAchievements(["first-step", "first-step"]);
  const cur = getDashboardData();
  assert.equal(cur.achievements.length, 1);
  saveDashboardData("corrupt");
  assert.equal(getDashboardData().version, 1);
  resetDashboardAnalytics();
  assert.equal(getDashboardData().activities.length, 0);
});
