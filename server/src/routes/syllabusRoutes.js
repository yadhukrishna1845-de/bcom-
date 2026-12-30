import { Router } from "express";
import { formatError } from "../utils/responseFormatter.js";

export function createSyllabusRouter({ syllabusService }) {
  const router = Router();

  router.get("/syllabus/versions", (_req, res) => {
    const versions = syllabusService.listVersions();
    return res.status(200).json({ success: true, versions });
  });

  router.get("/syllabus/admission-mappings", (_req, res) => {
    const mappings = syllabusService.listAdmissionMappings();
    return res.status(200).json({ success: true, mappings });
  });

  router.get("/syllabus/diff", (_req, res) => {
    const diff = syllabusService.getDiffReport();
    if (!diff) return res.status(404).json(formatError("NOT_FOUND", "Version diff report not found."));
    return res.status(200).json({ success: true, diff });
  });

  router.get("/syllabus/:version", (req, res) => {
    const detail = syllabusService.getVersionDetail(req.params.version);
    if (!detail) return res.status(404).json(formatError("NOT_FOUND", "Syllabus version not found."));
    return res.status(200).json({ success: true, syllabus: detail });
  });

  router.get("/syllabus/:version/semesters", (req, res) => {
    const semesters = syllabusService.listSemesters(req.params.version);
    if (!semesters) return res.status(404).json(formatError("NOT_FOUND", "Syllabus version not found."));
    return res.status(200).json({ success: true, semesters });
  });

  router.get("/syllabus/:version/courses", (req, res) => {
    const data = syllabusService.listCourses({
      version: req.params.version,
      semester: req.query.semester,
      category: req.query.category,
      minorGroup: req.query.minorGroup,
      q: req.query.q
    });
    if (!data) return res.status(404).json(formatError("NOT_FOUND", "Syllabus version not found."));
    return res.status(200).json({ success: true, count: data.courses.length, ...data });
  });

  router.get("/syllabus/:version/courses/:code", (req, res) => {
    const course = syllabusService.getCourseDetail(req.params.version, req.params.code);
    if (!course) return res.status(404).json(formatError("NOT_FOUND", "Course not found in this syllabus version."));
    return res.status(200).json({ success: true, course });
  });

  router.get("/syllabus/:version/model-papers", (req, res) => {
    const data = syllabusService.listModelPapers({
      version: req.params.version,
      semester: req.query.semester,
      courseCode: req.query.courseCode
    });
    if (!data) return res.status(404).json(formatError("NOT_FOUND", "Syllabus version not found."));
    return res.status(200).json({ success: true, count: data.papers.length, ...data });
  });

  return router;
}
