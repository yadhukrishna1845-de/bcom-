import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const VERSIONS = ["2024-25", "2026-27"];
const REQUIRED_FILES = [
  "manifest.json",
  "structure.json",
  "evaluation_scheme.json",
  "guidelines.json",
  "verification_report.json"
];

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

const summary = [];

for (const ver of VERSIONS) {
  const dir = path.resolve("server/data/syllabus", ver);
  for (const f of REQUIRED_FILES) {
    assert.ok(fs.existsSync(path.join(dir, f)), `Missing ${ver}/${f}`);
  }

  const manifest = readJson(path.join(dir, "manifest.json"));
  const structure = readJson(path.join(dir, "structure.json"));
  const evalScheme = readJson(path.join(dir, "evaluation_scheme.json"));
  const guidelines = readJson(path.join(dir, "guidelines.json"));
  const report = readJson(path.join(dir, "verification_report.json"));

  const expectedCode = `uoc-bcom-hons-${ver}`;
  assert.equal(manifest.syllabusVersionCode, expectedCode);
  assert.equal(structure.syllabusVersionCode, expectedCode);
  assert.equal(evalScheme.syllabusVersionCode, expectedCode);
  assert.equal(guidelines.syllabusVersionCode, expectedCode);
  assert.equal(report.syllabusVersionCode, expectedCode);

  // Verify 8 semesters and exact credit/mark sums
  assert.equal(structure.semesters.length, 8, `${ver}: expected 8 semesters`);
  const threeYrCredits = structure.semesters.slice(0, 6).reduce((s, sem) => s + sem.totalCredits, 0);
  const fourYrCredits = structure.semesters.reduce((s, sem) => s + sem.totalCredits, 0);
  const threeYrMarks = structure.semesters.slice(0, 6).reduce((s, sem) => s + sem.totalMarks, 0);
  const fourYrMarks = structure.semesters.reduce((s, sem) => s + sem.totalMarks, 0);

  assert.equal(threeYrCredits, 133, `${ver}: 3-year credits mismatch`);
  assert.equal(fourYrCredits, 177, `${ver}: 4-year credits mismatch`);
  assert.equal(threeYrMarks, 3325, `${ver}: 3-year marks mismatch`);
  assert.equal(fourYrMarks, 4425, `${ver}: 4-year marks mismatch`);

  // Verify unique course codes across catalog tables
  const allCatalogCodes = [];
  for (const sem of structure.semesters) {
    for (const slot of sem.slots) {
      if (slot.courseCode) allCatalogCodes.push(slot.courseCode);
    }
  }
  for (const grp of structure.majorElectiveSpecializations) {
    for (const c of grp.courses) allCatalogCodes.push(c.courseCode);
  }
  for (const c of structure.majorElectivesNoSpecialization) allCatalogCodes.push(c.courseCode);
  for (const mg of structure.minorGroups) {
    for (const sg of mg.subGroups) {
      for (const c of sg.courses) allCatalogCodes.push(c.courseCode);
    }
  }
  for (const cat of Object.values(structure.foundationCourses)) {
    for (const c of cat) allCatalogCodes.push(c.courseCode);
  }

  const seen = new Set();
  const duplicates = [];
  for (const code of allCatalogCodes) {
    if (seen.has(code)) duplicates.push(code);
    seen.add(code);
  }
  assert.equal(duplicates.length, 0, `${ver}: duplicate codes found: ${duplicates.join(", ")}`);

  // Version isolation check (Group F Business & Financial Studies exists ONLY in 2026-27)
  const hasNewF1 = seen.has("COM1MN111") && seen.has("COM8MN312");
  if (ver === "2024-25") {
    assert.equal(hasNewF1, false, "2024-25 must NOT contain 2026-27 Minor Group F courses");
    const tourism = structure.minorGroups.find((g) => g.isVocational);
    assert.equal(tourism.groupLetter, "F", "2024-25 Tourism Vocational Minor must be Group F");
  } else {
    assert.equal(hasNewF1, true, "2026-27 MUST contain new Minor Group F (COM1MN111..COM8MN312)");
    const tourism = structure.minorGroups.find((g) => g.isVocational);
    assert.equal(tourism.groupLetter, "G", "2026-27 Tourism Vocational Minor must be Group G");
  }

  // Verify evaluation scheme mark sums
  for (const row of evalScheme.courseEvaluationMatrix) {
    assert.equal(row.internalOpenEndedOrPracticum + row.internalFourModules, row.internalTotal);
    assert.equal(row.internalTotal + row.externalTotal, row.totalMarks);
  }
  const qpMajorSum = evalScheme.questionPaperPatterns[0].sections.reduce((s, x) => s + x.ceilingMarks, 0);
  const qpGfcSum = evalScheme.questionPaperPatterns[1].sections.reduce((s, x) => s + x.ceilingMarks, 0);
  assert.equal(qpMajorSum, 70);
  assert.equal(qpGfcSum, 50);

  // Verify guidelines mark sums
  const internSum = guidelines.internship.evaluation.reduce((s, x) => s + x.marks, 0);
  const optSum = guidelines.optionalProject.evaluation.reduce((s, x) => s + x.marks, 0);
  const resSum = guidelines.researchProject.evaluation.reduce((s, x) => s + x.marks, 0);
  assert.equal(internSum, 50);
  assert.equal(optSum, 300);
  assert.equal(resSum, 300);

  summary.push({
    version: ver,
    syllabusVersionCode: expectedCode,
    semesters: 8,
    threeYrCredits,
    fourYrCredits,
    uniqueCatalogCourses: seen.size,
    majorElectiveGroups: structure.majorElectiveSpecializations.length,
    minorGroupCount: structure.minorGroups.length,
    minorSubGroupCount: structure.minorGroups.reduce((s, g) => s + g.subGroups.length, 0),
    flaggedIssues: report.issues.length
  });
}

console.log(JSON.stringify({ ok: true, results: summary }, null, 2));
