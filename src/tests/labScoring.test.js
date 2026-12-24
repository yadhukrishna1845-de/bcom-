import test from "node:test";
import assert from "node:assert/strict";
import { computeLabScore, calculateHintPenalty, getPerformanceRating } from "../utils/labScoring.js";

test("Hint penalties and final score clamp at 0", () => {
  assert.equal(calculateHintPenalty(0), 0);
  assert.equal(calculateHintPenalty(1), 5);
  assert.equal(calculateHintPenalty(2), 15);
  assert.equal(calculateHintPenalty(3), 30);

  const res = computeLabScore({ baseScore: 100, correctCount: 9, totalCount: 10, hintsUsed: 1 });
  assert.equal(res.accuracyPct, 90);
  assert.equal(res.finalScore, 85);
  assert.equal(res.rating, "Very Good");

  const floorRes = computeLabScore({ baseScore: 100, correctCount: 1, totalCount: 10, hintsUsed: 3 });
  assert.equal(floorRes.finalScore, 0);
  assert.equal(getPerformanceRating(95), "Excellent");
});
