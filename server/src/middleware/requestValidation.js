import { z } from "zod";
import { formatError } from "../utils/responseFormatter.js";

export function createChatRequestValidator(envConfig) {
  const maxMsg = envConfig.maxMessageLength || 4000;
  const maxHist = envConfig.maxHistoryMessages || 12;

  const historyItemSchema = z.object({
    role: z.enum(["user", "assistant"]),
    text: z.string().trim().min(1).max(maxMsg)
  });

  const contextSchema = z
    .object({
      page: z.string().max(180).optional(),
      route: z.string().max(180).optional(),
      pageType: z
        .enum([
          "home",
          "lab",
          "company",
          "compare",
          "department",
          "role",
          "career-finder",
          "dashboard",
          "syllabus",
          "practical-labs",
          "subjects",
          "theory",
          "assessments",
          "assignments",
          "exam-prep",
          "general"
        ])
        .optional(),
      title: z.string().max(180).optional(),
      labId: z.string().max(80).optional(),
      labName: z.string().max(160).optional(),
      difficulty: z.string().max(30).optional(),
      task: z.string().max(500).optional(),
      hintLevel: z.number().int().min(1).max(3).optional(),
      companyName: z.string().max(140).optional(),
      examMode: z.enum(["timed", "practice", "none"]).optional(),
      syllabusVersion: z.string().max(40).optional(),
      semester: z.number().int().min(1).max(8).optional(),
      courseCode: z.string().max(40).optional(),
      learningLanguage: z.string().max(20).optional(),
      santaMode: z.string().max(40).optional(),
      studentInputs: z.record(z.union([z.string().max(160), z.number(), z.boolean()])).optional()
    })
    .strict()
    .optional();

  const chatSchema = z.object({
    message: z.string().trim().min(1, "Please enter a valid message and try again.").max(maxMsg, `Message must not exceed ${maxMsg} characters.`),
    sessionId: z.string().trim().min(1).max(80).optional(),
    history: z.array(historyItemSchema).max(maxHist).optional().default([]),
    context: contextSchema
  });

  return (req, res, next) => {
    if (!req.is("application/json")) {
      return res.status(415).json(formatError("INVALID_CONTENT_TYPE", "Content-Type must be application/json."));
    }
    const serializedContextLen = req.body?.context ? JSON.stringify(req.body.context).length : 0;
    if (serializedContextLen > 4000) {
      return res.status(400).json(formatError("CONTEXT_TOO_LARGE", "Page context payload exceeds allowed limit."));
    }

    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(
        formatError(
          "INVALID_REQUEST",
          parsed.error.issues[0]?.message || "Please enter a valid message and try again."
        )
      );
    }
    req.validatedChat = parsed.data;
    next();
  };
}
