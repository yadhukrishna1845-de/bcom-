import { Router } from "express";
import { z } from "zod";
import { formatError } from "../utils/responseFormatter.js";

const profileSchema = z.object({
  admissionYear: z.string().min(4).max(20).optional(),
  syllabusVersionCode: z.string().max(40).optional(),
  semester: z.number().int().min(1).max(8).optional(),
  pathwayId: z.enum(["degree-3yr", "honours-4yr", "honours-research-4yr"]).optional(),
  majorSubject: z.string().max(120).optional(),
  minorGroup: z.string().max(80).optional(),
  minorSubgroup: z.string().max(80).optional(),
  selectedElectives: z.array(z.string().max(40)).max(12).optional(),
  learningLanguage: z.enum(["en", "ml", "simple_en", "en_ml"]).optional(),
  explanationMode: z.enum(["beginner", "student", "detailed", "practical", "exam_prep"]).optional()
});

const lessonSchema = z.object({
  versionCode: z.string().max(40).optional(),
  courseId: z.string().max(100).optional(),
  courseCode: z.string().min(2).max(40),
  moduleNo: z.string().min(1).max(20),
  topicKey: z.string().min(1).max(160),
  status: z.enum(["opened", "completed", "revised"]).optional(),
  modeUsed: z.string().max(30).optional(),
  languageUsed: z.string().max(20).optional()
});

const labAttemptSchema = z.object({
  versionCode: z.string().max(40).optional(),
  labId: z.string().min(1).max(80),
  labTitle: z.string().max(140).optional(),
  courseCode: z.string().max(40).optional(),
  moduleNo: z.string().max(20).optional(),
  difficulty: z.enum(["easy", "medium", "advanced"]).optional(),
  score: z.number().min(0).max(100),
  maxScore: z.number().min(1).max(1000).optional(),
  accuracyPct: z.number().min(0).max(100).optional(),
  passed: z.boolean().optional(),
  answers: z.record(z.any()).optional(),
  feedback: z.record(z.any()).optional()
});

const assessmentSchema = z.object({
  attemptId: z.string().max(80).optional(),
  versionCode: z.string().max(40).optional(),
  assessmentType: z.enum(["topic_test", "module_test", "semester_mock", "practical_exam", "custom"]).optional(),
  courseCode: z.string().max(40).optional(),
  moduleNo: z.string().max(20).optional(),
  title: z.string().min(1).max(160),
  totalMarks: z.number().positive(),
  marksObtained: z.number().min(0),
  correctCount: z.number().int().min(0).optional(),
  incorrectCount: z.number().int().min(0).optional(),
  unansweredCount: z.number().int().min(0).optional(),
  breakdown: z.record(z.any()).optional(),
  sourceLabel: z.string().max(120).optional(),
  timeSpentSec: z.number().min(0).optional()
});

const assignmentCreateSchema = z.object({
  versionCode: z.string().min(4).max(40),
  courseCode: z.string().min(2).max(40),
  moduleNo: z.string().max(20).optional(),
  title: z.string().min(3).max(160),
  assignmentType: z.string().max(40).optional(),
  objective: z.string().max(400).optional(),
  instructions: z.string().max(2000).optional(),
  submissionFormat: z.string().max(80).optional(),
  dueDate: z.string().max(40).nullable().optional(),
  maxMarks: z.number().int().min(1).max(100).optional(),
  rubric: z.array(z.string()).max(15).optional()
});

const mappingUpdateSchema = z.object({
  admissionYear: z.string().min(4).max(20),
  syllabusVersionCode: z.string().min(4).max(40),
  isVerified: z.boolean(),
  flaggedNote: z.string().max(500).optional()
});

export function createAcademicRouter({ academicService, syllabusService, authMiddleware, supabaseSyncService = null }) {
  const router = Router();

  // --- Student Academic Profile & Progress (authenticated) ---
  router.get("/academic/profile", authMiddleware.requireAuth, (req, res) => {
    const profile = academicService.getProfile(req.user.id);
    return res.status(200).json({ success: true, profile });
  });

  router.patch("/academic/profile", authMiddleware.requireAuth, (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid profile."));
    }
    const profile = academicService.updateProfile(req.user.id, parsed.data);
    return res.status(200).json({ success: true, profile });
  });

  router.get("/academic/summary", authMiddleware.requireAuth, (req, res) => {
    const summary = academicService.getAcademicSummary(req.user.id);
    return res.status(200).json({ success: true, summary });
  });

  router.get("/academic/lessons", authMiddleware.requireAuth, (req, res) => {
    const lessons = academicService.listLessonProgress(req.user.id, req.query.version, req.query.courseCode);
    return res.status(200).json({ success: true, lessons });
  });

  router.post("/academic/lessons/progress", authMiddleware.requireAuth, (req, res) => {
    const parsed = lessonSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid lesson progress."));
    }
    const lessons = academicService.recordLessonProgress(req.user.id, parsed.data);
    return res.status(200).json({ success: true, lessons });
  });

  router.get("/academic/labs/history", authMiddleware.requireAuth, (req, res) => {
    const history = academicService.listSubjectLabHistory(req.user.id, req.query.version);
    return res.status(200).json({ success: true, ...history });
  });

  router.post("/academic/labs/attempts", authMiddleware.requireAuth, (req, res) => {
    const parsed = labAttemptSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid lab attempt."));
    }
    const history = academicService.saveSubjectLabAttempt(req.user.id, parsed.data);
    return res.status(201).json({ success: true, ...history });
  });

  router.get("/academic/assessments", authMiddleware.requireAuth, (req, res) => {
    const assessments = academicService.listAssessments(req.user.id, req.query.version);
    return res.status(200).json({ success: true, assessments });
  });

  router.post("/academic/assessments", authMiddleware.requireAuth, (req, res) => {
    const parsed = assessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid assessment."));
    }
    const assessments = academicService.saveAssessment(req.user.id, parsed.data);
    return res.status(201).json({ success: true, assessments });
  });

  // --- Assignments (public list with optional auth to see own submission) ---
  router.get("/assignments", authMiddleware.optionalAuth, (req, res) => {
    const items = academicService.listAssignments({
      versionCode: req.query.version,
      courseCode: req.query.courseCode,
      userId: req.user?.id || null
    });
    return res.status(200).json({ success: true, count: items.length, assignments: items });
  });

  router.post("/assignments/:id/submit", authMiddleware.requireAuth, (req, res, next) => {
    try {
      const contentText = String(req.body?.contentText || "").trim();
      if (contentText.length < 10) {
        return res.status(400).json(formatError("VALIDATION_ERROR", "Please write at least 10 characters in your submission."));
      }
      const submission = academicService.submitAssignment(req.user.id, req.params.id, {
        contentText,
        attachmentName: req.body?.attachmentName || ""
      });
      return res.status(201).json({ success: true, submission });
    } catch (err) {
      return next(err);
    }
  });

  // --- Faculty Management (faculty or admin only) ---
  router.get(
    "/faculty/overview",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("faculty", "admin"),
    (_req, res) => {
      const overview = academicService.getFacultyOverview();
      return res.status(200).json({ success: true, overview });
    }
  );

  router.get(
    "/faculty/students/:studentId",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("faculty", "admin"),
    (req, res, next) => {
      try {
        const report = academicService.getStudentDetailedReport(req.params.studentId, req.user);
        return res.status(200).json({ success: true, report });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.post(
    "/faculty/assignments",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("faculty", "admin"),
    (req, res, next) => {
      try {
        const parsed = assignmentCreateSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid assignment."));
        }
        const assignment = academicService.createAssignment(req.user, parsed.data);
        return res.status(201).json({ success: true, assignment });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.post(
    "/faculty/submissions/:id/review",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("faculty", "admin"),
    (req, res, next) => {
      try {
        const submission = academicService.reviewSubmission(req.user, req.params.id, {
          marksAwarded: req.body?.marksAwarded,
          instructorFeedback: req.body?.instructorFeedback
        });
        return res.status(200).json({ success: true, submission });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.post(
    "/faculty/supplementary",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("faculty", "admin"),
    (req, res) => {
      const item = academicService.addSupplementaryContent(req.user, req.body || {});
      return res.status(201).json({ success: true, item });
    }
  );

  // --- Admin Governance (admin only) ---
  router.get(
    "/admin/overview",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("admin"),
    (_req, res) => {
      const overview = syllabusService.getAdminOverview();
      return res.status(200).json({ success: true, overview });
    }
  );

  router.put(
    "/admin/admission-mappings",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("admin"),
    (req, res, next) => {
      try {
        const parsed = mappingUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid mapping."));
        }
        const mappings = syllabusService.updateAdmissionMapping({ ...parsed.data, actor: req.user });
        return res.status(200).json({ success: true, mappings });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get(
    "/admin/supabase/status",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("admin"),
    async (_req, res) => {
      if (!supabaseSyncService) {
        return res.status(200).json({ success: true, supabase: { configured: false, reachable: false, status: "not_configured" } });
      }
      const base = supabaseSyncService.getStatus();
      const ping = await supabaseSyncService.checkConnection();
      return res.status(200).json({ success: true, supabase: { ...base, ...ping } });
    }
  );

  router.post(
    "/admin/supabase/sync",
    authMiddleware.requireAuth,
    authMiddleware.requireRole("admin"),
    async (_req, res, next) => {
      try {
        if (!supabaseSyncService) {
          return res.status(503).json(formatError("SUPABASE_NOT_CONFIGURED", "Supabase sync service is unavailable."));
        }
        const result = await supabaseSyncService.syncAllToSupabase();
        return res.status(200).json({ success: true, result });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}
