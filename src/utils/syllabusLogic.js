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

export const SYLLABUS_FILTER_PILLS = [
  "All",
  "Major Core",
  "Elective",
  "Minor",
  "MDC",
  "SEC",
  "VAC",
  "Foundation"
];

export const RESEARCH_COURSE_CODES = new Set([
  "COM6CJ306",
  "COM8CJ489",
  "COM8CJ449",
  "COM8CJ499"
]);

export function getPathwayById(data, pathwayId) {
  const pathways = Array.isArray(data?.programme?.pathways)
    ? data.programme.pathways
    : [];
  return (
    pathways.find((p) => p.id === pathwayId) ||
    pathways.find((p) => p.id === "honours-4yr") ||
    pathways[0] ||
    null
  );
}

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
  const filtered =
    revisionId === "2026-27" || includeUpcoming
      ? groups
      : groups.filter((g) => g.addedInRevision !== "2026-27");

  // Official 2026-27 order (U.O. 6775/2026/Admn) re-lettered Vocational Minor Tourism Management from Group F to Group G.
  return filtered.map((g) => {
    if (revisionId === "2026-27" && g.id === "group-f-tourism-vocational") {
      return {
        ...g,
        code: "Group G (Vocational)",
        tracks: (g.tracks || []).map((t) => ({
          ...t,
          code: t.code === "F1" ? "G1" : t.code === "F2" ? "G2" : t.code
        }))
      };
    }
    return g;
  });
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
export function buildUnifiedSemesterEntries(data, revisionId, pathwayId = null) {
  const activePathway = pathwayId ? getPathwayById(data, pathwayId) : null;
  const allowedSemesters = activePathway?.semesters?.length
    ? new Set(activePathway.semesters.map(Number))
    : null;

  const decorateForPathway = (entry) => {
    if (!pathwayId) return entry;
    const code = entry.code || "";
    if (pathwayId === "degree-3yr") {
      if (code === "COM6CJ349") {
        return { ...entry, pathwayBadge: "Required Exit Internship (2 Cr)" };
      }
      return entry;
    }
    if (pathwayId === "honours-research-4yr") {
      if (code === "COM8CJ449") {
        return {
          ...entry,
          displayCode: "COM8CJ499",
          title: "Research Project / Dissertation (Honours with Research)",
          pathwayBadge: "Mandatory Research Dissertation (12 Cr)",
          isResearchCore: true,
          note: "Mandatory 12-credit research project/dissertation (360 Hours, 300 Marks: 90 Internal + 210 External) replacing COM8CJ406–408."
        };
      }
      if (code === "COM8CJ489") {
        return {
          ...entry,
          pathwayBadge: "Mandatory Research Methodology (4 Cr)",
          isResearchCore: true
        };
      }
      if (code === "COM6CJ306") {
        return {
          ...entry,
          pathwayBadge: "Research Foundation (4 Cr)",
          isResearchCore: true
        };
      }
      if (code === "COM8CJ406" || code === "COM8CJ407" || code === "COM8CJ408") {
        return {
          ...entry,
          pathwayBadge: "Replaced by COM8CJ499 Dissertation"
        };
      }
    }
    if (pathwayId === "honours-4yr") {
      if (code === "COM8CJ449") {
        return {
          ...entry,
          pathwayBadge: "Optional Honours Project (12 Cr)"
        };
      }
      if (code === "COM8CJ406" || code === "COM8CJ407" || code === "COM8CJ408") {
        return {
          ...entry,
          pathwayBadge: "Core Set (or 12-Cr Project)"
        };
      }
      if (code === "COM8CJ489") {
        return {
          ...entry,
          pathwayBadge: "Research Track Alternative"
        };
      }
    }
    return entry;
  };

  const baseCourses = (Array.isArray(data?.courses) ? data.courses : [])
    .filter((course) => {
      if (allowedSemesters && !allowedSemesters.has(Number(course.semester))) {
        return false;
      }
      if (pathwayId === "honours-research-4yr") {
        // Keep the research dissertation + methodology prominent; hide non-research Sem VIII general electives
        if (course.category === "Elective" && course.semester === 8) return false;
      }
      return true;
    })
    .map((course) =>
      decorateForPathway({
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
        if (allowedSemesters && !allowedSemesters.has(Number(mc.semester))) {
          continue;
        }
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
    (Array.isArray(spec.semesters) ? spec.semesters : [])
      .filter((sem) => !allowedSemesters || allowedSemesters.has(Number(sem)))
      .map((sem) => {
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
    if (category && category !== "All") {
      if (category === "MDC" || category === "SEC" || category === "VAC") {
        if (item.foundationType !== category) return false;
      } else if (category === "Research") {
        if (!item.isResearchCore && !RESEARCH_COURSE_CODES.has(item.code) && !RESEARCH_COURSE_CODES.has(item.altCode)) {
          return false;
        }
      } else if (item.category !== category) {
        return false;
      }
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
