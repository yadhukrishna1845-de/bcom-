import syllabusData from "../data/syllabus.json";
import {
  ROMAN_SEMESTERS,
  SYLLABUS_CATEGORIES,
  SYLLABUS_FILTER_PILLS,
  normalizeSearchToken,
  matchesSyllabusQuery,
  getPathwayById as getPathwayByIdPure,
  getRevisionById as getRevisionByIdPure,
  getEvaluationPattern as getEvaluationPatternPure,
  getTotalCourseHours,
  getMinorGroupsForRevision as getMinorGroupsForRevisionPure,
  getUpcomingMinorGroups as getUpcomingMinorGroupsPure,
  buildUnifiedSemesterEntries as buildUnifiedSemesterEntriesPure,
  filterSyllabusEntries,
  groupEntriesBySemester,
  getCategoryBadgeClass,
  getModuleTypeBadgeClass
} from "./syllabusLogic";

export {
  ROMAN_SEMESTERS,
  SYLLABUS_CATEGORIES,
  SYLLABUS_FILTER_PILLS,
  normalizeSearchToken,
  matchesSyllabusQuery,
  getTotalCourseHours,
  filterSyllabusEntries,
  groupEntriesBySemester,
  getCategoryBadgeClass,
  getModuleTypeBadgeClass
};

export function getSyllabusData() {
  return syllabusData;
}

export function getPathwayById(pathwayId) {
  return getPathwayByIdPure(syllabusData, pathwayId);
}

export function getRevisionById(revisionId) {
  return getRevisionByIdPure(syllabusData, revisionId);
}

export function getEvaluationPattern(patternId) {
  return getEvaluationPatternPure(syllabusData, patternId);
}

export function getMinorGroupsForRevision(revisionId, options) {
  return getMinorGroupsForRevisionPure(syllabusData, revisionId, options);
}

export function getUpcomingMinorGroups(revisionId) {
  return getUpcomingMinorGroupsPure(syllabusData, revisionId);
}

export function buildUnifiedSemesterEntries(revisionId, pathwayId = null) {
  return buildUnifiedSemesterEntriesPure(syllabusData, revisionId, pathwayId);
}
