import { sanitizeString } from "../utils/sanitizeInput.js";

export function buildSafeContext(rawContext = {}) {
  if (!rawContext || typeof rawContext !== "object") {
    return {
      page: "/",
      pageType: "general",
      summaryLine: "User is browsing B.Com Career Lab."
    };
  }

  const page = sanitizeString(rawContext.route || rawContext.page || "/", 180);
  const pageType = sanitizeString(rawContext.pageType || "general", 30);
  const title = sanitizeString(rawContext.title || "", 180);
  const labId = sanitizeString(rawContext.labId || "", 80);
  const labName = sanitizeString(rawContext.labName || "", 160);
  const difficulty = sanitizeString(rawContext.difficulty || "", 30);
  const task = sanitizeString(rawContext.task || "", 500);
  const companyName = sanitizeString(rawContext.companyName || "", 140);
  const examMode = sanitizeString(rawContext.examMode || "none", 20);
  const hintLevel = Number(rawContext.hintLevel) || 1;

  const safeInputs = {};
  if (rawContext.studentInputs && typeof rawContext.studentInputs === "object") {
    for (const [k, v] of Object.entries(rawContext.studentInputs).slice(0, 12)) {
      const cleanKey = sanitizeString(String(k), 40);
      if (cleanKey) safeInputs[cleanKey] = sanitizeString(String(v), 120);
    }
  }

  const parts = [`Current route: ${page} (type: ${pageType})`];
  if (title) parts.push(`Page title: ${title}`);
  if (labName) parts.push(`Active Lab: ${labName} [${labId}] (Difficulty: ${difficulty || "easy"})`);
  if (companyName) parts.push(`Active Company Profile: ${companyName}`);
  if (task) parts.push(`Active Exercise / Question: ${task}`);
  if (examMode === "timed") parts.push("Exam Integrity Flag: User is in ACTIVE TIMED MOCK EXAM MODE — do NOT give direct question answers.");
  if (Object.keys(safeInputs).length > 0) parts.push(`Visible Student Inputs: ${JSON.stringify(safeInputs)}`);

  return {
    page,
    pageType,
    labId,
    labName,
    difficulty,
    task,
    companyName,
    examMode,
    hintLevel,
    safeInputs,
    summaryText: parts.join("\n")
  };
}
