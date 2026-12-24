/**
 * Deterministic Intent Router & Guardrail Pre-Classifier for SANTA AI.
 * Classifies prompts into:
 *   - math_check
 *   - practice_lab_tutor
 *   - platform_navigation
 *   - career_guidance
 *   - theory_qa
 * Plus attaches compliance & dashboard context flags.
 */

export const INTENTS = {
  MATH_CHECK: "math_check",
  PRACTICE_LAB_TUTOR: "practice_lab_tutor",
  PLATFORM_NAVIGATION: "platform_navigation",
  CAREER_GUIDANCE: "career_guidance",
  THEORY_QA: "theory_qa"
};

export function routeSantaIntent({ message = "", context = {} } = {}) {
  const q = String(message || "").trim().toLowerCase();

  const isPersonalizedAdviceRequest =
    /\b(should i buy|which stock should|invest my savings|guarantee.*job|guaranteed placement|evade tax|hide income|file my itr for me|legal advice for my case|sue my employer|recommend stocks to buy)\b/i.test(
      q
    );

  const isOutOfScopeMarketOrCutoff =
    /\b(today'?s? share price|live stock price|nifty price today|sensex today|bitcoin price|crypto price prediction|us gaap asc|sec 10-k|hmrc uk vat|irs form 1040|202[6-9] official ssc cutoff|released yesterday cutoff|weather today|who won the match|movie review)\b/i.test(
      q
    );

  const isDashboardPersonalQuery =
    /\b(my dashboard|my completed labs|my labs|my weak areas|my weak topics|my score|my scores|what should i practice next|my progress|my streak|my saved roles)\b/i.test(
      q
    ) || context.pageType === "dashboard";

  // Strip section/year/version identifiers like "FY 2024-25", "115BAC", "87A", "80C", "1.0 to 6.0" before checking for calculation operands
  const withoutIds = q
    .replace(/\bfy\s*20\d{2}(-\d{2})?\b/gi, "")
    .replace(/\b(sec(tion)?\s*)?(115bac|87a|80c|80d|202[0-9])\b/gi, "")
    .replace(/\b[1-6]\.0\b/g, "");
  const hasCalcOperands = /\d/.test(withoutIds);
  const mathVerbs =
    /\b(calculate|compute|check if|check whether|verify balance|find the|solve for|how much tax|what is my tax|compare .*tax for|what is the emi)\b|[=]/i.test(
      q
    );
  const mathKeywords =
    /\b(calculate|compute|check|verify|depreciation|slm|wdv|current ratio|quick ratio|debt[- ]to[- ]equity|net profit margin|roe|roa|gst|cgst|sgst|igst|itc|income tax|115bac|taxable income|emi|foir|ltv|eoq|cash conversion|ccc|dio|dso|dpo|assets|liabilities|equity|debit|credit|dr\s*=|trial balance)\b/i.test(
      q
    );

  const navKeywords =
    /\b(where can i|where is|how do i find|how to open|navigate|which page|link to|take me to|where to practice|where are the|open the)\b/i.test(
      q
    );

  const labTutorKeywords =
    /\b(solve this lab|hint|stuck on|trial balance doesn't match|doesn't tally|not tallying|wrong posting|what entry should|journal entry for|error of principle|error of commission|compensating error|check my entry|practice lab)\b/i.test(
      q
    );

  const careerKeywords =
    /\b(career|job role|salary|ctc|ca vs|acca|cfa|cma|nism|certifications?|skill development|resume|interview|what track|career finder|b\.?com graduates)\b/i.test(
      q
    );

  let intent = INTENTS.THEORY_QA;

  if ((hasCalcOperands && mathKeywords && !navKeywords) || (hasCalcOperands && mathVerbs && !navKeywords)) {
    intent = INTENTS.MATH_CHECK;
  } else if (
    labTutorKeywords ||
    (context.pageType === "lab" && !navKeywords && !careerKeywords && !/^(what is|explain|define|distinguish|compare)/i.test(q))
  ) {
    intent = INTENTS.PRACTICE_LAB_TUTOR;
  } else if (navKeywords) {
    intent = INTENTS.PLATFORM_NAVIGATION;
  } else if (careerKeywords) {
    intent = INTENTS.CAREER_GUIDANCE;
  } else if (mathKeywords && !hasCalcOperands) {
    intent = INTENTS.THEORY_QA;
  }

  return {
    intent,
    flags: {
      isPersonalizedAdviceRequest,
      isOutOfScopeMarketOrCutoff,
      isDashboardPersonalQuery,
      hasNumbers: hasCalcOperands
    }
  };
}
