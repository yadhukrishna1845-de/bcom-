import { Router } from "express";
import { z } from "zod";
import { formatError } from "../utils/responseFormatter.js";

const labAttemptSchema = z.object({
  labName: z.string().max(120).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  score: z.number().min(0).max(100),
  accuracy: z.number().min(0).max(100).optional(),
  completionPct: z.number().min(0).max(100).optional(),
  hintsUsed: z.number().int().min(0).max(10).optional(),
  timeTakenSec: z.number().min(0).optional(),
  deptId: z.string().max(40).optional(),
  category: z.string().max(60).optional(),
  completedAt: z.string().max(40).optional()
});

const examAttemptSchema = z.object({
  attemptId: z.string().min(1).max(80),
  examId: z.string().min(1).max(60),
  examName: z.string().min(1).max(120),
  mode: z.string().max(20).optional(),
  netScore: z.number(),
  maxMarks: z.number(),
  accuracyPct: z.number().min(0).max(100),
  normalizedPct: z.number().min(0).max(100),
  correctCount: z.number().int().min(0),
  incorrectCount: z.number().int().min(0),
  unattemptedCount: z.number().int().min(0),
  negativeMarksDeducted: z.number().optional(),
  timeSpentSec: z.number().min(0).optional(),
  submittedAt: z.string().max(40).optional()
});

const companyCaseSchema = z.object({
  companyName: z.string().max(120).optional(),
  score: z.number().min(0).max(100),
  correctCount: z.number().int().min(0),
  totalCount: z.number().int().min(1)
});

const careerFinderSchema = z.object({
  topRoles: z.array(z.any()).max(10),
  topDepartments: z.array(z.any()).max(10),
  answers: z.record(z.any()).optional()
});

export function createStudentRouter({ studentService, authMiddleware }) {
  const router = Router();
  router.use("/student", authMiddleware.requireAuth);

  router.get("/student/state", (req, res) => {
    const state = studentService.getHydratedState(req.user.id);
    return res.status(200).json({ success: true, state });
  });

  router.post("/student/saved-roles/:roleId/toggle", (req, res) => {
    const data = studentService.toggleSavedRole(req.user.id, req.params.roleId);
    return res.status(200).json({ success: true, ...data });
  });

  router.post("/student/labs/:labId/attempts", (req, res) => {
    const parsed = labAttemptSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid lab attempt."));
    }
    const data = studentService.saveLabAttempt(req.user.id, {
      labId: req.params.labId,
      ...parsed.data
    });
    return res.status(201).json({ success: true, ...data });
  });

  router.delete("/student/labs/:labId", (req, res) => {
    const data = studentService.resetLabProgress(req.user.id, req.params.labId);
    return res.status(200).json({ success: true, ...data });
  });

  router.delete("/student/labs", (req, res) => {
    const data = studentService.resetLabProgress(req.user.id, null);
    return res.status(200).json({ success: true, ...data });
  });

  router.post("/student/exams/attempts", (req, res) => {
    const parsed = examAttemptSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid exam submission."));
    }
    const examHistory = studentService.saveExamAttempt(req.user.id, parsed.data);
    return res.status(201).json({ success: true, examHistory });
  });

  router.post("/student/companies/:companyId/cases", (req, res) => {
    const parsed = companyCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid case payload."));
    }
    const companyCaseProgress = studentService.saveCompanyCaseAttempt(req.user.id, {
      companyId: req.params.companyId,
      ...parsed.data
    });
    return res.status(201).json({ success: true, companyCaseProgress });
  });

  router.post("/student/career-finder", (req, res) => {
    const parsed = careerFinderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid career finder payload."));
    }
    const careerFinderResult = studentService.saveCareerFinderResult(req.user.id, parsed.data);
    return res.status(201).json({ success: true, careerFinderResult });
  });

  router.post("/student/achievements/sync", (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const achievements = studentService.syncAchievements(req.user.id, ids);
    return res.status(200).json({ success: true, achievements });
  });

  router.post("/student/activity", (req, res) => {
    const activities = studentService.recordActivity(req.user.id, req.body || {});
    return res.status(201).json({ success: true, activities });
  });

  router.post("/student/reset", (req, res) => {
    const mode = req.body?.mode === "all" ? "all" : "analytics";
    const state = studentService.resetStudentData(req.user.id, mode);
    return res.status(200).json({ success: true, state });
  });

  router.get("/student/chat-history", (req, res) => {
    const messages = studentService.getChatHistory(req.user.id);
    return res.status(200).json({ success: true, messages });
  });

  return router;
}
