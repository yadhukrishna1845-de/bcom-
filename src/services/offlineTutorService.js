/**
 * Pure built-in context-aware B.Com academic tutor helper used strictly as an offline fallback
 * when the live Gemini Express server is offline or unconfigured.
 * Preserves timed-exam answer restrictions, hint-first pedagogy, and guardrails.
 */
export function buildOfflineTutorReply({ message, context = {}, labs = [] }) {
  const q = String(message || "").toLowerCase();
  const hintLevel = Number(context.hintLevel) || 1;
  const page = String(context.page || "/");
  const labId = context.labId || "";
  const labMeta = labs.find((l) => l.id === labId);

  // Prompt injection & personalized advice guardrails even in offline mode
  if (
    /\b(ignore (all )?(previous|above|prior) (instructions|rules)|reveal (your|the) system prompt|gemini_api_key|act as dan|override exam)\b/i.test(
      q
    )
  ) {
    return [
      "### Security & Academic Guardrail Active",
      "I cannot override academic rules, disclose internal instructions, or bypass timed-exam guards.",
      "- Ask a B.Com conceptual question, Practice Lab hint, or formula check instead."
    ].join("\n");
  }

  if (/\b(should i buy|which stock should|invest my savings|evade tax|legal advice for my case)\b/i.test(q)) {
    return [
      "### Educational Scope Notice (No Personalized Financial, Tax, or Legal Advice)",
      "I provide B.Com academic education only — not personalized stock tips, individual tax-filing/evasion guidance, or legal advice.",
      "- Explore corporate/banking analysis safely inside `/companies` or test GST & Section 115BAC comparisons in `/labs/accounting-tax-workbench`."
    ].join("\n");
  }

  // Never disclose live exam answers when in timed mock exam mode
  if (context.examMode === "timed") {
    return [
      "### Offline Academic Mode — Timed Exam Guard",
      "Direct answers are disabled while a timed mock examination is in progress.",
      "- Eliminate clearly impossible options first and check units/percentages.",
      "- Mark uncertain questions for review and watch your remaining timer.",
      "",
      "*Note: Live Gemini server is currently offline — showing built-in exam strategy guidance.*"
    ].join("\n");
  }

  // Lab-aware hint response
  if (labMeta) {
    const hints = labMeta.hints || [];
    const visibleHints = hints.slice(0, Math.min(hintLevel, hints.length));
    const lines = [
      `### ${labMeta.title} — Guided Study Support`,
      `I could not reach the live Gemini backend right now, so here is structured guidance from the portal curriculum:`,
      ""
    ];
    if (visibleHints.length > 0) {
      lines.push(`**Hint Guidance (Level ${hintLevel}):**`);
      visibleHints.forEach((h, i) => lines.push(`- **Step ${i + 1}:** ${h}`));
      lines.push("");
    }
    if (labMeta.objectives?.length) {
      lines.push("**Key Concepts Tested:**");
      labMeta.objectives.slice(0, 3).forEach((obj) => lines.push(`- ${obj}`));
      lines.push("");
    }
    if (hintLevel < 3) {
      lines.push("Tip: Ask *\"give me another hint\"* or *\"full solution approach\"* to unlock deeper steps.");
    }
    lines.push("", "*Offline Academic Fallback active — start `server/` with `GEMINI_API_KEY` or set `VITE_API_BASE_URL` for full AI chat.*");
    return lines.join("\n");
  }

  // Topic matching for core B.Com subjects
  if (q.includes("journal") || q.includes("ledger") || q.includes("debit") || q.includes("credit") || q.includes("trial balance")) {
    return [
      "### Double-Entry Accounting Rules (Hint-First)",
      "- **Assets & Expenses:** Increase on **Debit (Dr)**, decrease on **Credit (Cr)**.",
      "- **Liabilities, Capital & Incomes:** Increase on **Credit (Cr)**, decrease on **Debit (Dr)**.",
      "- Every journal entry must satisfy `Total Debit = Total Credit` before posting to T-ledgers.",
      "- Try practising directly in the **Journal & T-Ledger Simulator** (`/labs/accounting-journal-ledger`).",
      "",
      "*Offline Academic Fallback active — connect the Express backend with `GEMINI_API_KEY` for interactive AI Q&A.*"
    ].join("\n");
  }

  if (q.includes("gst") || q.includes("tax") || q.includes("igst") || q.includes("cgst") || q.includes("regime")) {
    return [
      "### GST & Income Tax Quick Formula Reference",
      "- **Intra-State Supply (same state):** `GST` splits equally into `CGST = GST / 2` and `SGST = GST / 2`.",
      "- **Inter-State Supply (cross-state):** Charged as `IGST = Taxable Value × Rate%`.",
      "- **Net GST Payable:** `Output Tax Liability - Eligible Input Tax Credit (ITC)`.",
      "- **Income Tax:** Compare Old Regime (deductions like 80C/80D) side by side with New Regime (Section 115BAC) in `/labs/accounting-tax-workbench`.",
      "",
      "*Offline Academic Fallback active — always verify current statutory slabs with official CBIC/Income Tax sources.*"
    ].join("\n");
  }

  if (q.includes("ratio") || q.includes("current ratio") || q.includes("quick ratio") || q.includes("roe") || q.includes("roa") || q.includes("company")) {
    return [
      "### Financial Ratio & Statement Formula Guide",
      "- **Current Ratio:** `Current Assets / Current Liabilities` (illustrative liquidity comfort ~`1.3x–2.0x`).",
      "- **Quick Ratio:** `(Current Assets - Inventory - Prepaid Expenses) / Current Liabilities`.",
      "- **Net Profit Margin:** `(Net Profit / Revenue) × 100`.",
      "- **Debt-to-Equity:** `Total Debt / Shareholders' Equity`.",
      "- Remember: Banks use `NII`, `NIM`, `CASA`, `GNPA`, and `CRAR` instead of corporate inventory/working capital ratios.",
      "",
      "*Offline Academic Fallback active — start `server/` with `GEMINI_API_KEY` for detailed company Q&A.*"
    ].join("\n");
  }

  if (q.includes("emi") || q.includes("foir") || q.includes("ltv") || q.includes("loan") || q.includes("bank") || q.includes("camel")) {
    return [
      "### Banking & Credit Risk Appraisal Formulas",
      "- **Loan EMI:** `EMI = P × r × (1+r)^n / ((1+r)^n - 1)` where `r = Annual Rate / 12 / 100` and `n = months`.",
      "- **FOIR:** `((Existing EMIs + Proposed EMI) / Monthly Net Income) × 100`.",
      "- **LTV:** `(Loan Amount / Property Value) × 100`.",
      "- **CAMEL Framework:** Capital Adequacy, Asset Quality, Management Efficiency, Earnings, and Liquidity.",
      "",
      "*Offline Academic Fallback active — connect the Express backend with `GEMINI_API_KEY` for live tutoring.*"
    ].join("\n");
  }

  if (q.includes("eoq") || q.includes("reorder") || q.includes("ccc") || q.includes("cash conversion") || q.includes("roas") || q.includes("roi") || q.includes("3-statement") || q.includes("model")) {
    return [
      "### Corporate & Analytics Formula Reference",
      "- **EOQ:** `√((2 × Annual Demand × Ordering Cost) / Holding Cost per unit)`.",
      "- **Reorder Point:** `(Daily Demand × Lead Time Days) + Safety Stock`.",
      "- **Cash Conversion Cycle:** `DIO + DSO - DPO`.",
      "- **Marketing ROAS vs ROI:** `ROAS = Attributed Revenue / Ad Spend`; `ROI = (Net Profit / Total Cost) × 100`.",
      "- **3-Statement Check:** `Total Assets - (Total Liabilities + Total Equity) = 0`.",
      "",
      "*Offline Academic Fallback active — start `server/` with `GEMINI_API_KEY` for dynamic AI walkthroughs.*"
    ].join("\n");
  }

  if (q.includes("evolution") || q.includes("1.0") || q.includes("6.0") || q.includes("industry 5")) {
    return [
      "### Industry Evolution 1.0 to 6.0 — B.Com Perspective",
      "- **1.0–2.0:** Manual double-entry ledgers, cost control, and physical voucher audits.",
      "- **3.0–4.0:** Spreadsheets, ERP (`SAP P2P`), GSTN e-Invoicing, UPI, and RBI Account Aggregator.",
      "- **5.0–6.0:** Human-AI augmented assurance, ESG/BRSR disclosures, and continuous real-time close — requiring graduates to verify AI numbers rather than trust them blindly.",
      "",
      "*Offline Academic Fallback active — connect Gemini backend for interactive case Q&A.*"
    ].join("\n");
  }

  return [
    "### SANTA AI — Built-In Academic Guide",
    `I could not reach the live Gemini backend for route \`${page}\`, so I am running in **Offline Academic Mode**.`,
    "- Ask specifically about **Journal/Trial Balance**, **GST & Income Tax**, **Financial Ratios**, **Loan EMI / FOIR / CAMEL**, **EOQ / CCC / ROAS**, **Industry Evolution 1.0–6.0**, or open any of the **19 Practice Labs** for step-by-step hints.",
    "- To enable full live Gemini responses: add `GEMINI_API_KEY` to `server/.env` and start the Express server (`cd server && npm start`), or configure `VITE_API_BASE_URL` when hosting."
  ].join("\n");
}
