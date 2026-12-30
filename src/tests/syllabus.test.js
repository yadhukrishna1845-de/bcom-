import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  ROMAN_SEMESTERS,
  buildUnifiedSemesterEntries,
  filterSyllabusEntries,
  getEvaluationPattern,
  getMinorGroupsForRevision,
  getPathwayById,
  getRevisionById,
  getTotalCourseHours,
  getUpcomingMinorGroups,
  groupEntriesBySemester,
  matchesSyllabusQuery,
  normalizeSearchToken
} from "../utils/syllabusLogic.js";

const require = createRequire(import.meta.url);
const syllabus = require("../data/syllabus.json");
const labs = require("../data/labs.json");
const departments = require("../data/departments.json");

test("Syllabus metadata, pathways (133/177/177), revisions, and evaluation marks are valid", () => {
  assert.equal(syllabus.programme.university, "University of Calicut");
  assert.equal(syllabus.programme.department, "Commerce");
  assert.equal(syllabus.programme.framework, "CUFYUGP Regulations 2024");

  const revIds = syllabus.programme.revisions.map((r) => r.id);
  assert.deepEqual(revIds, ["2024-25", "2026-27"]);
  assert.equal(getRevisionById(syllabus, "2024-25").orderNumber, "U.O. No. 3843/2025/Admn");
  assert.equal(getRevisionById(syllabus, "2026-27").orderNumber, "U.O. No. 6775/2026/Admn");
  assert.equal(getRevisionById(syllabus, "unknown-rev").id, "2026-27");

  const pathwaysById = Object.fromEntries(syllabus.programme.pathways.map((p) => [p.id, p]));
  assert.equal(pathwaysById["degree-3yr"].credits, 133);
  assert.equal(pathwaysById["honours-4yr"].credits, 177);
  assert.equal(pathwaysById["honours-research-4yr"].credits, 177);

  assert.equal(getEvaluationPattern(syllabus, "major-pattern-a").totalMarks, 100);
  assert.equal(getEvaluationPattern(syllabus, "major-pattern-b").totalMarks, 100);
  assert.equal(getEvaluationPattern(syllabus, "foundation").totalMarks, 75);
  assert.equal(getEvaluationPattern(syllabus, "internship").totalMarks, 50);
  assert.equal(getEvaluationPattern(syllabus, "project").totalMarks, 300);
  assert.equal(getEvaluationPattern(syllabus, "non-existent"), null);

  const internship = syllabus.courses.find((c) => c.code === "COM6CJ349");
  assert.equal(internship.credits, 2);
  assert.equal(getEvaluationPattern(syllabus, internship.evaluationPatternId).totalMarks, 50);
  assert.equal(getTotalCourseHours(internship), 60);

  const project = syllabus.courses.find((c) => c.code === "COM8CJ449");
  assert.equal(project.altCode, "COM8CJ499");
  assert.equal(project.credits, 12);
  assert.equal(getEvaluationPattern(syllabus, project.evaluationPatternId).totalMarks, 300);
  assert.equal(getTotalCourseHours(project), 360);
});

test("Every course entry has valid semester (I-VIII), code, title, credits, category, modules, and foreign keys", () => {
  const courseIds = syllabus.courses.map((c) => c.id);
  assert.equal(new Set(courseIds).size, courseIds.length, "Duplicate course IDs found");

  const labIdSet = new Set(labs.map((l) => l.id));
  const deptIdSet = new Set(departments.map((d) => d.id));
  const validCategories = new Set(["Major Core", "Elective", "Minor", "Foundation"]);

  const majorCore = syllabus.courses.filter((c) => c.category === "Major Core");
  assert.equal(majorCore.length, 24);
  assert.equal(syllabus.courses.filter((c) => c.category === "Elective").length, 3);
  assert.equal(syllabus.courses.filter((c) => c.category === "Foundation").length, 6);

  for (const c of syllabus.courses) {
    assert.ok(ROMAN_SEMESTERS[c.semester], `Invalid semester for ${c.code}`);
    assert.ok(typeof c.code === "string" && c.code.trim().length > 0, `Missing code for ${c.id}`);
    assert.ok(typeof c.title === "string" && c.title.trim().length > 0, `Missing title for ${c.code}`);
    assert.ok(Number.isFinite(c.credits) && c.credits > 0, `Invalid credits for ${c.code}`);
    assert.ok(validCategories.has(c.category), `Invalid category for ${c.code}`);
    assert.ok(Array.isArray(c.modules), `modules must be an array for ${c.code}`);
    assert.ok(getEvaluationPattern(syllabus, c.evaluationPatternId), `Missing evaluation pattern for ${c.code}`);

    for (const lid of c.relatedLabIds || []) {
      assert.ok(labIdSet.has(lid), `Course ${c.code} references missing lab ${lid}`);
    }
    for (const did of c.relatedDeptIds || []) {
      assert.ok(deptIdSet.has(did), `Course ${c.code} references missing dept ${did}`);
    }
    for (const m of c.modules) {
      assert.ok(m.number && m.title && m.hours > 0, `Invalid module in ${c.code}`);
    }
  }
});

test("Semester, category, and slash-alias search filtering work accurately", () => {
  const entries2026 = buildUnifiedSemesterEntries(syllabus, "2026-27");
  assert.ok(entries2026.length > 40);

  // Semester filter
  const sem6 = filterSyllabusEntries(entries2026, { semester: "6" });
  assert.ok(sem6.length >= 6);
  assert.ok(sem6.every((x) => x.semester === 6));

  // Category filter
  const minorOnly = filterSyllabusEntries(entries2026, { category: "Minor" });
  assert.ok(minorOnly.length >= 8);
  assert.ok(minorOnly.every((x) => x.category === "Minor"));

  const foundationOnly = filterSyllabusEntries(entries2026, { category: "Foundation" });
  assert.equal(foundationOnly.length, 6);

  const electiveOnly = filterSyllabusEntries(entries2026, { category: "Elective" });
  assert.equal(electiveOnly.length, 19); // 8 specs * 2 semesters (16) + 3 Sem VIII general electives

  // Slash-separated course code alias queries (with and without spaces)
  assert.equal(normalizeSearchToken("  COM1CJ101  /  COM1MN100 "), "com1cj101/com1mn100");
  const alias1 = filterSyllabusEntries(entries2026, { query: "COM1CJ101 / COM1MN100" });
  assert.equal(alias1.length, 1);
  assert.equal(alias1[0].code, "COM1CJ101");

  const alias2 = filterSyllabusEntries(entries2026, { query: "COM6CJ304/COM8MN320" });
  assert.equal(alias2.length, 1);
  assert.equal(alias2[0].code, "COM6CJ304");

  const alias3 = filterSyllabusEntries(entries2026, { query: "COM8CJ449 / COM8CJ499" });
  assert.equal(alias3.length, 1);
  assert.equal(alias3[0].code, "COM8CJ449");

  // Module title search
  const modSearch = filterSyllabusEntries(entries2026, { query: "Ind AS 110" });
  assert.equal(modSearch.length, 1);
  assert.equal(modSearch[0].code, "COM3CJ202");

  // Empty search results guard
  const none = filterSyllabusEntries(entries2026, { query: "NON_EXISTENT_COURSE_999" });
  assert.deepEqual(none, []);
  assert.deepEqual(groupEntriesBySemester(none), []);

  // Grouping order & Roman numerals
  const grouped = groupEntriesBySemester(entries2026);
  assert.deepEqual(
    grouped.map((g) => g.roman),
    ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
  );
});

test("Revision switching updates Minor groups & course revision notes accurately", () => {
  const minor2024 = getMinorGroupsForRevision(syllabus, "2024-25");
  const minor2026 = getMinorGroupsForRevision(syllabus, "2026-27");
  assert.equal(minor2024.length, 6);
  assert.equal(minor2026.length, 7);

  assert.equal(
    minor2024.some((g) => g.name === "Business and Finance Studies"),
    false
  );
  assert.equal(
    minor2026.some((g) => g.name === "Business and Finance Studies"),
    true
  );

  const upcomingFor2024 = getUpcomingMinorGroups(syllabus, "2024-25");
  assert.equal(upcomingFor2024.length, 1);
  assert.equal(upcomingFor2024[0].name, "Business and Finance Studies");
  assert.equal(getUpcomingMinorGroups(syllabus, "2026-27").length, 0);

  const entries2024 = buildUnifiedSemesterEntries(syllabus, "2024-25");
  const com2cj101 = entries2024.find((c) => c.code === "COM2CJ101");
  const com2mn103 = entries2024.find((c) => c.code === "COM2MN103");
  const com3mn203 = entries2024.find((c) => c.code === "COM3MN203");
  assert.ok(com2cj101.activeRevisionNote.includes("U.O. 3843/2025/Admn"));
  assert.ok(com2mn103.activeRevisionNote.includes("Ind AS 16"));
  assert.ok(com3mn203.activeRevisionNote.includes("AS 36"));

  const entries2026 = buildUnifiedSemesterEntries(syllabus, "2026-27");
  const sec5 = entries2026.find((c) => c.code === "COM5FS112");
  assert.ok(sec5.activeRevisionNote.includes("U.O. 6775/2026/Admn"));
});

test("Defensive guards handle missing optional modules, null arrays, and invalid hours", () => {
  assert.equal(getTotalCourseHours(null), 0);
  assert.equal(getTotalCourseHours({}), 0);
  assert.equal(
    getTotalCourseHours({ modules: [{ hours: 10 }, { hours: null }, { hours: -5 }, { hours: "15" }] }),
    25
  );
  assert.deepEqual(filterSyllabusEntries(null, { query: "test" }), []);
  assert.deepEqual(groupEntriesBySemester(null), []);
  assert.equal(matchesSyllabusQuery(null, "abc"), false);
  assert.equal(matchesSyllabusQuery({ code: "COM1CJ101" }, ""), true);
});

test("Programme pathway selection isolates 3-Year (6 sem), 4-Year Honours (8 sem), and Research tracks", () => {
  const degree = getPathwayById(syllabus, "degree-3yr");
  assert.equal(degree.credits, 133);
  assert.deepEqual(degree.semesters, [1, 2, 3, 4, 5, 6]);

  const degreeEntries = buildUnifiedSemesterEntries(syllabus, "2026-27", "degree-3yr");
  assert.ok(degreeEntries.length > 0);
  assert.ok(degreeEntries.every((e) => e.semester >= 1 && e.semester <= 6));
  const exitInternship = degreeEntries.find((e) => e.code === "COM6CJ349");
  assert.ok(exitInternship?.pathwayBadge.includes("Internship"));

  const honoursEntries = buildUnifiedSemesterEntries(syllabus, "2026-27", "honours-4yr");
  assert.ok(honoursEntries.some((e) => e.semester === 7));
  assert.ok(honoursEntries.some((e) => e.semester === 8));
  assert.ok(honoursEntries.some((e) => e.code === "COM8EJ401"));
  assert.ok(
    honoursEntries.find((e) => e.code === "COM8CJ449")?.pathwayBadge.includes("Optional")
  );

  const researchEntries = buildUnifiedSemesterEntries(syllabus, "2026-27", "honours-research-4yr");
  assert.ok(researchEntries.some((e) => e.semester === 8));
  assert.equal(researchEntries.some((e) => e.code === "COM8EJ401"), false);
  const dissertation = researchEntries.find((e) => e.code === "COM8CJ449");
  assert.equal(dissertation.displayCode, "COM8CJ499");
  assert.equal(dissertation.isResearchCore, true);
  assert.ok(dissertation.pathwayBadge.includes("Mandatory"));

  const researchOnly = filterSyllabusEntries(researchEntries, { category: "Research" });
  assert.ok(researchOnly.some((e) => e.code === "COM6CJ306"));
  assert.ok(researchOnly.some((e) => e.code === "COM8CJ489"));
  assert.ok(researchOnly.some((e) => e.displayCode === "COM8CJ499"));

  // MDC / SEC / VAC category filters
  assert.equal(filterSyllabusEntries(degreeEntries, { category: "MDC" }).length, 2);
  assert.equal(filterSyllabusEntries(degreeEntries, { category: "SEC" }).length, 2);
  assert.equal(filterSyllabusEntries(degreeEntries, { category: "VAC" }).length, 2);

  // Tourism Management re-lettered to Group G in 2026-27 while staying Group F in 2024-25
  const m2024 = getMinorGroupsForRevision(syllabus, "2024-25");
  const m2026 = getMinorGroupsForRevision(syllabus, "2026-27");
  assert.equal(
    m2024.find((g) => g.id === "group-f-tourism-vocational").code,
    "Group F (Vocational)"
  );
  assert.equal(
    m2026.find((g) => g.id === "group-f-tourism-vocational").code,
    "Group G (Vocational)"
  );
});
