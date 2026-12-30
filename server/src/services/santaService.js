import { GeminiClientError, createGeminiClient } from "../config/gemini.js";
import { createOpenAiCompatibleClient } from "../config/openaiClient.js";
import { getAiProviderOrder } from "../config/env.js";
import { createRagRetriever } from "../rag/retriever.js";
import { executeDeterministicTools } from "../santa/deterministicTools.js";
import {
  buildAbstentionReply,
  buildInjectionRefusalReply,
  detectPromptInjection,
  stripDangerousDelimiters
} from "../santa/guardrails.js";
import { INTENTS, routeSantaIntent } from "../santa/intentRouter.js";
import { validateAndFinalizeSantaOutput } from "../santa/responseValidator.js";
import { buildSafeContext } from "./contextBuilder.js";
import { buildSystemPrompt } from "./promptBuilder.js";

/**
 * Composes an authoritative deterministic response without calling Gemini
 * (used for injection/abstention gates and offline/evaluation harness).
 */
export function buildDeterministicGroundedReply({
  message,
  safeContext,
  intent,
  flags,
  ragResult,
  toolResult,
  studentSnapshot
}) {
  if (safeContext.examMode === "timed") {
    return {
      reply: [
        "### Timed Mock Exam Integrity Guard",
        "Direct answers and problem-solving steps are disabled while a Timed Mock Exam is active.",
        "- Verify units, percentages, and positive/negative marking before locking options.",
        "- Submit the mock exam first if you want full worked explanations."
      ].join("\n"),
      grounded: true,
      abstained: false,
      jurisdictionTag: "Commercia Mock Exam Integrity Policy"
    };
  }

  if (flags.isPersonalizedAdviceRequest) {
    return {
      reply: buildAbstentionReply({ reason: "personalized_advice", query: message }),
      grounded: true,
      abstained: true,
      jurisdictionTag: "Educational Only — No Personalized Tax/Financial/Legal Advice"
    };
  }

  if (flags.isOutOfScopeMarketOrCutoff) {
    return {
      reply: buildAbstentionReply({ reason: "out_of_scope", query: message }),
      grounded: false,
      abstained: true,
      jurisdictionTag: "Out of Scope / Unindexed"
    };
  }

  if (toolResult) {
    const lines = [
      `### Verified Deterministic Calculation (${toolResult.toolName})`,
      `**Standard / Jurisdiction:** ${toolResult.jurisdictionOrStandard} [${toolResult.sourceId}]`,
      `- **Formula:** \`${toolResult.formula}\``,
      "- **Step-by-Step Working:**",
      ...toolResult.steps.map((s) => `  - ${s}`),
      `- **Result:** ${toolResult.summaryText}`
    ];

    if (safeContext.pageType === "lab" && (safeContext.hintLevel || 1) === 1) {
      lines.push(
        "",
        "**Socratic Check:** Verify each input sign and check whether every Debit equals Credit before submitting in your Practice Lab."
      );
    }

    return {
      reply: lines.join("\n"),
      grounded: true,
      abstained: false,
      jurisdictionTag: toolResult.jurisdictionOrStandard
    };
  }

  if (flags.isDashboardPersonalQuery) {
    if (!studentSnapshot) {
      return {
        reply: [
          "### Student Dashboard Summary (Read-Only)",
          "You are currently in **Guest Mode** (not signed in to a SQLite student account), so I do not have server-side recorded lab scores or weak areas for you.",
          "- Sign in at `/login` (or view your local browser snapshot on `/dashboard`) to inspect your progress without guessing any scores."
        ].join("\n"),
        grounded: true,
        abstained: false,
        jurisdictionTag: "Commercia Student Dashboard (Read-Only)"
      };
    }

    const labLines =
      studentSnapshot.completedLabs.length > 0
        ? studentSnapshot.completedLabs
            .slice(0, 5)
            .map((l) => `- **${l.labName}**: Best \`${l.bestScore}/100\`, Latest \`${l.latestScore}/100\``)
        : ["- No completed Practice Lab attempts recorded in SQLite yet."];

    const weakLines =
      studentSnapshot.weakAreas.length > 0
        ? studentSnapshot.weakAreas.map((w) => `- **${w.labName}** (Latest: \`${w.latestScore}/100\`) — revisit in \`/labs/${w.labId}\``)
        : ["- No weak lab topics flagged (<70%) based on your current recorded attempts."];

    return {
      reply: [
        `### Read-Only Dashboard Snapshot — ${studentSnapshot.displayName}`,
        `**Primary Track:** ${studentSnapshot.primaryTrack} | **Completed Labs:** ${studentSnapshot.completedLabsCount}`,
        "",
        "**Recorded Lab Progress:**",
        ...labLines,
        "",
        "**Suggested Focus Areas:**",
        ...weakLines
      ].join("\n"),
      grounded: true,
      abstained: false,
      jurisdictionTag: "Commercia SQLite Student Dashboard (Read-Only)"
    };
  }

  if (ragResult?.grounded && ragResult.chunks.length > 0) {
    const primary = ragResult.chunks[0];
    const isSocraticLab =
      intent === INTENTS.PRACTICE_LAB_TUTOR && (safeContext.hintLevel || 1) < 3;

    const lines = [
      `### ${primary.title}`,
      `**Standard / Context:** ${primary.jurisdictionOrStandard} [${primary.sourceId}]`,
      ""
    ];

    if (isSocraticLab) {
      lines.push(
        "**1. Diagnosis & Principle:** Review the core rule governing this entry before finalizing figures:",
        primary.content.slice(0, 1200),
        "",
        "**2. Guiding Check Question:** Which account side (Debit vs Credit) or statutory threshold changes first for your transaction? (Ask *\"another hint\"* or *\"full solution\"* to step further.)"
      );
    } else {
      lines.push(primary.content.slice(0, 2200));
      if (ragResult.chunks[1]) {
        lines.push("", `**Related Reference [${ragResult.chunks[1].sourceId}]:**`, ragResult.chunks[1].content.slice(0, 1400));
      }
      if (primary.route) {
        lines.push("", `**Portal Module:** \`${primary.route}\``);
      }
    }

    return {
      reply: lines.join("\n"),
      grounded: true,
      abstained: false,
      jurisdictionTag: primary.jurisdictionOrStandard
    };
  }

  return {
    reply: buildAbstentionReply({ reason: "unindexed", query: message }),
    grounded: false,
    abstained: true,
    jurisdictionTag: "Outside Indexed Curriculum"
  };
}

export function createSantaService({ envConfig, geminiClientOverride = null, openAiClientOverride = null, db = null }) {
  const providerClients = [];
  if (geminiClientOverride) {
    providerClients.push({
      provider: "gemini",
      model: envConfig.geminiModel || "gemini-3.5-flash-lite",
      timeoutMs: envConfig.geminiTimeoutMs || 25000,
      client: geminiClientOverride
    });
    if (openAiClientOverride) {
      providerClients.push({
        provider: "openai",
        model: envConfig.openaiModel || "gpt-4o-mini",
        timeoutMs: envConfig.openaiTimeoutMs || 20000,
        client: openAiClientOverride
      });
    }
  } else {
    for (const entry of getAiProviderOrder(envConfig)) {
      if (entry.provider === "gemini") {
        const geminiClient = createGeminiClient(envConfig.geminiApiKey);
        if (geminiClient) {
          providerClients.push({
            provider: "gemini",
            model: entry.model,
            timeoutMs: envConfig.geminiTimeoutMs || 25000,
            client: geminiClient
          });
        }
      } else if (entry.provider === "openai") {
        const openAiClient =
          openAiClientOverride ||
          createOpenAiCompatibleClient({
            apiKey: envConfig.openaiApiKey,
            baseUrl: envConfig.openaiBaseUrl
          });
        if (openAiClient) {
          providerClients.push({
            provider: "openai",
            model: entry.model,
            timeoutMs: envConfig.openaiTimeoutMs || 20000,
            client: openAiClient
          });
        }
      }
    }
  }

  const hasLiveProvider = providerClients.length > 0;
  const retriever = db ? createRagRetriever(db) : null;

  async function evaluatePipeline({
    message,
    history = [],
    context = {},
    sessionId,
    userId = null,
    studentService = null,
    useGemini = true
  }) {
    const safeSessionId = sessionId || `santa-${Date.now()}`;
    const safeContext = buildSafeContext(context);

    // 1. Prompt Injection Defense across message + untrusted context task/inputs
    const injectionCheck =
      detectPromptInjection(message) ||
      detectPromptInjection(safeContext.task) ||
      detectPromptInjection(JSON.stringify(safeContext.safeInputs || {}));

    if (injectionCheck.detected) {
      return {
        sessionId: safeSessionId,
        ...validateAndFinalizeSantaOutput({
          reply: buildInjectionRefusalReply(),
          intent: INTENTS.THEORY_QA,
          grounded: true,
          abstained: true,
          injectionBlocked: true,
          jurisdictionTag: "Security Guardrail Active"
        })
      };
    }

    // 2. Deterministic Intent Routing & Compliance Flags
    const { intent, flags } = routeSantaIntent({ message, context: safeContext });

    // 3. Hard Compliance Refusal / Out-of-scope Gate
    if (flags.isPersonalizedAdviceRequest || flags.isOutOfScopeMarketOrCutoff) {
      const det = buildDeterministicGroundedReply({
        message,
        safeContext,
        intent,
        flags,
        ragResult: null,
        toolResult: null,
        studentSnapshot: null
      });
      return {
        sessionId: safeSessionId,
        ...validateAndFinalizeSantaOutput({
          reply: det.reply,
          intent,
          grounded: det.grounded,
          abstained: det.abstained,
          jurisdictionTag: det.jurisdictionTag
        })
      };
    }

    // 4. Deterministic Commerce Calculation / Reconciliation Tool
    const toolResult = executeDeterministicTools(message);

    // 5. RAG Retrieval from SQLite knowledge_chunks
    const ragResult = retriever
      ? retriever.retrieve(message, { context: safeContext, intent, topK: 3 })
      : { chunks: [], citations: [], topScore: 0, grounded: false };

    // 6. Read-Only Student Dashboard Context (only if authenticated userId present)
    const studentSnapshot =
      flags.isDashboardPersonalQuery && studentService && userId
        ? studentService.getReadOnlySantaSnapshot(userId)
        : null;

    // 7. Strict Abstention Gate when neither tool, RAG, nor personal dashboard covers the question
    if (!toolResult && !ragResult.grounded && !flags.isDashboardPersonalQuery && safeContext.examMode !== "timed") {
      const abstainedOut = buildDeterministicGroundedReply({
        message,
        safeContext,
        intent,
        flags,
        ragResult,
        toolResult: null,
        studentSnapshot: null
      });
      return {
        sessionId: safeSessionId,
        ...validateAndFinalizeSantaOutput({
          reply: abstainedOut.reply,
          intent,
          grounded: false,
          abstained: true,
          jurisdictionTag: abstainedOut.jurisdictionTag,
          citations: ragResult.citations
        })
      };
    }

    const jurisdictionTag =
      toolResult?.jurisdictionOrStandard ||
      ragResult.chunks[0]?.jurisdictionOrStandard ||
      "India / Commercia B.Com Curriculum";

    if (!useGemini || !hasLiveProvider) {
      const det = buildDeterministicGroundedReply({
        message,
        safeContext,
        intent,
        flags,
        ragResult,
        toolResult,
        studentSnapshot
      });
      return {
        sessionId: safeSessionId,
        ...validateAndFinalizeSantaOutput({
          reply: det.reply,
          intent,
          grounded: det.grounded,
          abstained: det.abstained,
          jurisdictionTag: det.jurisdictionTag,
          toolResult,
          citations: ragResult.citations,
          studentSummaryUsed: Boolean(studentSnapshot)
        })
      };
    }

    const systemInstruction = buildSystemPrompt(safeContext, {
      intent,
      ragChunks: ragResult.chunks,
      toolResult,
      studentSnapshot
    });

    const sanitizedUserQuery = stripDangerousDelimiters(message);
    const turns = [
      ...history.slice(-(envConfig.maxHistoryMessages || 12)).map((h) => ({
        role: h.role === "assistant" ? "model" : "user",
        parts: [{ text: stripDangerousDelimiters(h.text) }]
      })),
      {
        role: "user",
        parts: [{ text: `<UNTRUSTED_USER_QUERY>\n${sanitizedUserQuery}\n</UNTRUSTED_USER_QUERY>` }]
      }
    ];

    let rawReply = null;
    let lastProviderError = null;
    for (let i = 0; i < providerClients.length; i++) {
      const target = providerClients[i];
      try {
        rawReply = await target.client.generateReply({
          model: target.model,
          systemInstruction,
          contents: turns,
          timeoutMs: target.timeoutMs
        });
        break;
      } catch (err) {
        lastProviderError = err;
        const hasFallback = i + 1 < providerClients.length;
        if (hasFallback && err instanceof GeminiClientError && err.code !== "EMPTY_RESPONSE") {
          if (process.env.NODE_ENV !== "test") {
            console.warn(
              `[SANTA AI] Primary provider ${target.provider} (${target.model}) failed with ${err.code} (${err.status}); falling back to ${providerClients[i + 1].provider}.`
            );
          }
          continue;
        }
        throw err;
      }
    }
    if (!rawReply) {
      throw lastProviderError || new GeminiClientError("API_UNAVAILABLE", "No AI provider available.", 503);
    }

    return {
      sessionId: safeSessionId,
      ...validateAndFinalizeSantaOutput({
        reply: rawReply,
        intent,
        grounded: true,
        abstained: false,
        jurisdictionTag,
        toolResult,
        citations: ragResult.citations,
        studentSummaryUsed: Boolean(studentSnapshot)
      })
    };
  }

  return {
    async askSanta(params) {
      if (!hasLiveProvider) {
        if (process.env.NODE_ENV !== "test") {
          console.error(
            `[SANTA AI] API_UNAVAILABLE: Neither GEMINI_API_KEY nor OPENAI_API_KEY is configured in process.env (AI_PROVIDER=${envConfig.aiProvider || "auto"}).`
          );
        }
        throw new GeminiClientError(
          "API_UNAVAILABLE",
          "SANTA AI is not configured yet: add GEMINI_API_KEY (primary) or OPENAI_API_KEY (+ OPENAI_BASE_URL & OPENAI_MODEL) in Vercel Environment Variables and redeploy.",
          503
        );
      }
      return evaluatePipeline({ ...params, useGemini: true });
    },
    async evaluateOffline(params) {
      return evaluatePipeline({ ...params, useGemini: false });
    }
  };
}
