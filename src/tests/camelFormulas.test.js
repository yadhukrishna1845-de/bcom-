import test from "node:test";
import assert from "node:assert/strict";
import { scoreCamelBank, buildCamelRadarData } from "../utils/camelFormulas.js";

test("CAMEL scores higher-is-better vs lower-is-better accurately", () => {
  const strong = scoreCamelBank({ car: 17, gnpa: 1.2, pcr: 78, costToIncome: 40, roa: 1.8, nim: 4.0, liquidRatio: 23, ltd: 78 });
  const weak = scoreCamelBank({ car: 9.5, gnpa: 8.5, pcr: 38, costToIncome: 68, roa: 0.2, nim: 1.9, liquidRatio: 8, ltd: 106 });

  assert.equal(strong.valid, true);
  assert.ok(strong.overallScore > weak.overallScore);
  assert.equal(strong.components.find((c) => c.key === "C").score, 5);
  assert.equal(weak.components.find((c) => c.key === "M").score, 1);

  const radar = buildCamelRadarData(strong, weak, "Bank A", "Bank B");
  assert.equal(radar.length, 5);
});
