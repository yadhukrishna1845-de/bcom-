export const ROMAN_SEMESTERS = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII"
};

export const SYLLABUS_CATEGORIES = [
  "All",
  "Major Core",
  "Elective",
  "Minor",
  "Foundation"
];

/**
 * Normalizes text for resilient course-code & alias search:
 * lowercases, normalizes slashes/spacing so "COM1CJ101 / COM1MN100"
 * and "COM1CJ101/COM1MN100" both match cleanly.
 */
export function normalizeSearchToken(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

export function getRevisionById(data, revisionId) {
  const revisions = Array.isArray(data?.programme?.revisions)
    ? data.programme.revisions
    : [];
  const defaultRevisionId = data?.programme?.defaultRevisionId;
  return (
    revisions.find((r) => r.id === revisionId) ||
    revisions.find((r) => r.id === defaultRevisionId) ||
    revisions[0] ||
    null
  );
}

export function getEvaluationPattern(data, patternId) {
  if (!patternId || !data?.programme?.evaluationPatterns) return null;
  return data.programme.evaluationPatterns[patternId] || null;
}

export function getTotalCourseHours(course) {
  if (!course || !Array.isArray(course.modules)) return 0;
  return course.modules.reduce((sum, m) => {
    const hrs = Number(m?.hours);
    return sum + (Number.isFinite(hrs) && hrs > 0 ? hrs : 0);
  }, 0);
}

export function getMinorGroupsForRevision(
  data,
  revisionId,
  { includeUpcoming = false } = {}
) {
  const groups = Array.isArray(data?.minorGroups) ? data.minorGroups : [];
  if (revisionId === "2026-27" || includeUpcoming) {
    return groups;
  }
  return groups.filter((g) => g.addedInRevision !== "2026-27");
}

export function getUpcomingMinorGroups(data, revisionId) {
  const groups = Array.isArray(data?.minorGroups) ? data.minorGroups : [];
  if (revisionId === "2026-27") return [];
  return groups.filter((g) => g.addedInRevision === "2026-27");
}

/**
 * Checks whether a single course/item matches a query string,
 * including slash-separated code aliases like "COM1CJ101 / COM1MN100".
 */
export function matchesSyllabusQuery(item, rawQuery) {
  const q = normalizeSearchToken(rawQuery);
  if (!q) return true;

  const codeAliasSpaced =
    item?.code && item?.altCode ? `${item.code} / ${item.altCode}` : "";
  const codeAliasCompact =
    item?.code && item?.altCode ? `${item.code}/${item.altCode}` : "";
  const moduleTitles = Array.isArray(item?.modules)
    ? item.modules.map((m) => m?.title).filter(Boolean)
    : [];

  const haystack = normalizeSearchToken(
    [
      item?.code,
      item?.altCode,
      codeAliasSpaced,
      codeAliasCompact,
      item?.title,
      item?.category,
      item?.specialisation,
      item?.groupLabel,
      item?.trackLabel,
      item?.foundationType,
      item?.note,
      item?.activeRevisionNote,
      ...moduleTitles
    ]
      .filter(Boolean)
      .join(" ")
  );

  return haystack.includes(q);
}

/**
 * Builds a unified list of syllabus entries for semester-wise filtering & search,
 * combining core/elective/foundation courses with concrete Minor track courses and
 * Sem V–VI Elective specialisation track entries.
 */
export function buildUnifiedSemesterEntries(data, revisionId) {
  const baseCourses = (Array.isArray(data?.courses) ? data.courses : []).map(
    (course) => ({
      ...course,
      modules: Array.isArray(course.modules) ? course.modules : [],
      referenceBooks: Array.isArray(course.referenceBooks)
        ? course.referenceBooks
        : [],
      entryType: "course",
      evaluationPattern: getEvaluationPattern(data, course.evaluationPatternId),
      totalHours: getTotalCourseHours(course),
      activeRevisionNote: course.revisionNotes?.[revisionId] || null
    })
  );

  const minorCourses = [];
  const visibleMinorGroups = getMinorGroupsForRevision(data, revisionId);
  for (const group of visibleMinorGroups) {
    for (const track of Array.isArray(group.tracks) ? group.tracks : []) {
      for (const mc of Array.isArray(track.courses) ? track.courses : []) {
        minorCourses.push({
          id: `minor-${String(mc.code).toLowerCase()}`,
          semester: mc.semester,
          code: mc.code,
          title: mc.title || `${track.name} — Minor Course`,
          credits: mc.credits || 4,
          category: "Minor",
          groupLabel: `${group.code}: ${group.name}`,
          trackLabel: `${track.code}: ${track.name}`,
          evaluationPatternId: mc.evaluationPatternId || "major-pattern-a",
          evaluationPattern: getEvaluationPattern(
            data,
            mc.evaluationPatternId || "major-pattern-a"
          ),
          activeRevisionNote: mc.revisionNotes?.[revisionId] || null,
          revisionNotes: mc.revisionNotes || undefined,
          note: `Part of ${group.code} (${group.name}) — ${track.code}: ${track.name}.`,
          modules: Array.isArray(mc.modules) ? mc.modules : [],
          referenceBooks: Array.isArray(mc.referenceBooks)
            ? mc.referenceBooks
            : [],
          totalHours: getTotalCourseHours(mc),
          entryType: "minor-course"
        });
      }
    }
  }

  const electiveTrackEntries = (
    Array.isArray(data?.electiveSpecialisations)
      ? data.electiveSpecialisations
      : []
  ).flatMap((spec) =>
    (Array.isArray(spec.semesters) ? spec.semesters : []).map((sem) => {
      const semCodes = (Array.isArray(spec.codes) ? spec.codes : []).filter((c) =>
        c.startsWith(`COM${sem}EJ`)
      );
      return {
        id: `elective-${spec.id}-s${sem}`,
        semester: sem,
        code: semCodes.length > 0 ? semCodes.join(", ") : spec.rangeLabel,
        title: `${spec.name} Specialisation Electives`,
        credits: spec.creditsEach || 4,
        category: "Elective",
        specialisation: spec.name,
        evaluationPatternId: "major-pattern-a",
        evaluationPattern: getEvaluationPattern(data, "major-pattern-a"),
        note: `${spec.creditsEach || 4} Credits each. Major Elective Specialisation ${spec.number} (${spec.rangeLabel}).`,
        modules: [],
        referenceBooks: [],
        totalHours: 0,
        entryType: "elective-track"
      };
    })
  );

  const catOrder = { "Major Core": 1, Elective: 2, Minor: 3, Foundation: 4 };
  return [...baseCourses, ...minorCourses, ...electiveTrackEntries].sort((a, b) => {
    if (a.semester !== b.semester) return a.semester - b.semester;
    const ca = catOrder[a.category] || 9;
    const cb = catOrder[b.category] || 9;
    if (ca !== cb) return ca - cb;
    return String(a.code || "").localeCompare(String(b.code || ""));
  });
}

export function filterSyllabusEntries(
  entries,
  { semester = "all", category = "All", query = "" } = {}
) {
  if (!Array.isArray(entries)) return [];
  return entries.filter((item) => {
    if (semester !== "all" && semester !== "" && semester != null) {
      if (Number(item.semester) !== Number(semester)) return false;
    }
    if (category && category !== "All" && item.category !== category) {
      return false;
    }
    if (!matchesSyllabusQuery(item, query)) return false;
    return true;
  });
}

export function groupEntriesBySemester(entries) {
  if (!Array.isArray(entries)) return [];
  const map = new Map();
  for (const item of entries) {
    const sem = Number(item.semester);
    if (!map.has(sem)) {
      map.set(sem, []);
    }
    map.get(sem).push(item);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([semester, items]) => ({
      semester,
      roman: ROMAN_SEMESTERS[semester] || String(semester),
      items
    }));
}

export function getCategoryBadgeClass(category) {
  switch (category) {
    case "Major Core":
      return "bg-[#1A7DF0]/12 text-[#1A7DF0] border border-[#1A7DF0]/25 dark:bg-[#1A7DF0]/20 dark:text-[#7BF2C0] dark:border-[#7BF2C0]/30";
    case "Elective":
      return "bg-[#7957F5]/12 text-[#7957F5] border border-[#7957F5]/25 dark:bg-[#7957F5]/25 dark:text-[#D4D7E5] dark:border-[#7957F5]/45";
    case "Minor":
      return "bg-[#7BF2C0]/30 text-[#080B35] border border-[#7BF2C0] dark:bg-[#7BF2C0]/15 dark:text-[#7BF2C0] dark:border-[#7BF2C0]/40";
    case "Foundation":
      return "bg-[#F4EC00]/35 text-[#080B35] border border-[#F4EC00] dark:bg-[#F4EC00]/15 dark:text-[#F4EC00] dark:border-[#F4EC00]/40";
    default:
      return "bg-[#F7F8FC] text-[#626879] border border-[#080B35]/12 dark:bg-[#171D58] dark:text-[#D4D7E5]";
  }
}

export function getModuleTypeBadgeClass(type) {
  switch (type) {
    case "Practicum":
      return "bg-[#7BF2C0]/35 text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]";
    case "Open-Ended":
      return "bg-[#F4EC00]/40 text-[#080B35] dark:bg-[#F4EC00]/20 dark:text-[#F4EC00]";
    default:
      return "bg-[#15D4D9]/18 text-[#080B35] dark:bg-[#15D4D9]/20 dark:text-[#15D4D9]";
  }
}
