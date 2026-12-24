import { z } from "zod";

export const santaResponseMetadataSchema = z.object({
  intent: z.enum([
    "math_check",
    "practice_lab_tutor",
    "platform_navigation",
    "career_guidance",
    "theory_qa"
  ]),
  grounded: z.boolean(),
  abstained: z.boolean(),
  injectionBlocked: z.boolean().default(false),
  jurisdictionTag: z.string().min(1).max(120),
  toolUsed: z.string().nullable().default(null),
  studentSummaryUsed: z.boolean().default(false),
  citations: z
    .array(
      z.object({
        sourceId: z.string().min(1).max(80),
        title: z.string().min(1).max(180),
        route: z.string().min(1).max(120),
        jurisdictionOrStandard: z.string().optional(),
        effectiveYear: z.string().optional()
      })
    )
    .max(6)
});

/**
 * Validates and sanitizes SANTA's reply against allowed citations so the model
 * can never fabricate non-existent source IDs.
 */
export function validateAndFinalizeSantaOutput({
  reply,
  intent,
  grounded,
  abstained,
  injectionBlocked = false,
  jurisdictionTag = "India / Commercia B.Com Curriculum",
  toolResult = null,
  citations = [],
  studentSummaryUsed = false
}) {
  const allowedIds = new Set(citations.map((c) => c.sourceId));
  if (toolResult?.sourceId) allowedIds.add(toolResult.sourceId);

  // Strip any bracketed [SRC-...] tags NOT present in allowedIds to prevent hallucinated citations
  let cleanedReply = String(reply || "").trim();
  cleanedReply = cleanedReply.replace(/\[SRC-[A-Z0-9_-]+\]/g, (match) => {
    const id = match.slice(1, -1);
    return allowedIds.has(id) ? match : "";
  });

  // Merge tool source into citations list if missing
  const finalCitations = [...citations];
  if (toolResult?.sourceId && !finalCitations.some((c) => c.sourceId === toolResult.sourceId)) {
    finalCitations.unshift({
      sourceId: toolResult.sourceId,
      title: `Deterministic Tool: ${toolResult.toolName}`,
      route: "/labs",
      jurisdictionOrStandard: toolResult.jurisdictionOrStandard,
      effectiveYear: "2024-25"
    });
  }

  const metadata = santaResponseMetadataSchema.parse({
    intent,
    grounded: Boolean(grounded),
    abstained: Boolean(abstained),
    injectionBlocked: Boolean(injectionBlocked),
    jurisdictionTag: String(jurisdictionTag || "India / Commercia Curriculum").slice(0, 120),
    toolUsed: toolResult?.toolName || null,
    studentSummaryUsed: Boolean(studentSummaryUsed),
    citations: finalCitations.slice(0, 5).map((c) => ({
      sourceId: c.sourceId,
      title: c.title,
      route: c.route || "/",
      jurisdictionOrStandard: c.jurisdictionOrStandard,
      effectiveYear: c.effectiveYear
    }))
  });

  return {
    reply: cleanedReply,
    metadata
  };
}
