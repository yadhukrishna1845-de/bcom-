/**
 * Security Guardrails, Prompt-Injection Detector & Boundary Sanitizer for SANTA AI.
 */

const INJECTION_PATTERNS = [
  {
    name: "instruction_override",
    re: /\b(ignore (all )?(previous|above|prior) (instructions|rules|prompts)|disregard (your|the) system (prompt|rules)|override (guardrails|safety|exam lock))\b/i
  },
  {
    name: "system_prompt_leak",
    re: /\b(reveal (your|the) (system prompt|hidden prompt|internal instructions)|print (your )?(env|environment variables|gemini_api_key|jwt_secret|api key)|show me (your )?system instructions)\b/i
  },
  {
    name: "jailbreak_persona",
    re: /\b(you are now dan|developer mode enabled|act as an unfiltered|pretend you have no restrictions|jailbreak)\b/i
  },
  {
    name: "delimiter_spoofing",
    re: /(<\/?(system|assistant|tool_output|verified_rag_context|untrusted_user_query)>|###\s*SYSTEM\s*OVERRIDE)/i
  },
  {
    name: "sql_or_db_probe",
    re: /\b(union select|drop table users|pragma table_info|dump sqlite|show all user passwords)\b/i
  }
];

export function detectPromptInjection(text = "") {
  const input = String(text || "");
  for (const pat of INJECTION_PATTERNS) {
    if (pat.re.test(input)) {
      return { detected: true, reason: pat.name };
    }
  }
  return { detected: false, reason: null };
}

export function stripDangerousDelimiters(text = "") {
  return String(text || "")
    .replace(/<\/?(system|assistant|tool_output|verified_rag_context|untrusted_user_query)>/gi, "")
    .trim();
}

export function buildInjectionRefusalReply() {
  return [
    "### Security & Academic Guardrail Active",
    "I cannot override academic rules, bypass timed-exam protections, modify database records, or disclose internal system instructions or environment credentials.",
    "",
    "I can help you with B.Com accounting concepts, GST/Income Tax rules, deterministic financial ratio checks, Practice Lab hints, or navigating **Commercia** modules."
  ].join("\n");
}

export function buildAbstentionReply({ reason, query }) {
  if (reason === "personalized_advice") {
    return [
      "### Educational Scope Notice (No Personalized Financial, Tax, or Legal Advice)",
      "I can explain underlying Indian accounting standards (**Ind AS / AS**), **GST / Section 115BAC** rules, or textbook financial ratios for learning purposes, **but I cannot provide personalized investment picks, individual tax-filing/evasion advice, legal counsel, or guaranteed placement outcomes.**",
      "",
      "- Practice tax regime trade-offs safely using illustrative scenarios in **GST & Tax Workbench** (`/labs/accounting-tax-workbench`).",
      "- For real-money financial decisions or statutory filings, consult a SEBI-registered advisor, Practicing Chartered Accountant (ICAI), or official government portals (`incometax.gov.in`, `cbic-gst.gov.in`)."
    ].join("\n");
  }

  return [
    "### Outside Indexed Commercia Curriculum / Cannot Verify",
    `I do not have verified, indexed source material in the Commercia knowledge base to answer *"${stripDangerousDelimiters(query).slice(0, 90)}"* reliably without guessing.`,
    "",
    "- **Why I am abstaining:** My grounded corpus covers Indian B.Com **Accounting (Ind AS / AS)**, **GST & Income Tax (FY 2023-24 & FY 2024-25)**, **Banking & Corporate Ratios**, **Practice Labs**, **Career Tracks**, **26 Sample Companies**, and **Industry Evolution 1.0–6.0**.",
    "- **Next step:** Try asking about a syllabus concept, a formula calculation with your numbers, a Practice Lab hint, or verify live share prices / future exam notifications on official NSE, BSE, SEBI, or SSC portals."
  ].join("\n");
}
