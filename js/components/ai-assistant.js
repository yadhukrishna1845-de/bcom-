(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  const AI_STORAGE_KEY = "commercia_ai_settings_v1";

  function loadAISettings() {
    try {
      const raw = localStorage.getItem(AI_STORAGE_KEY);
      if (!raw) {
        return {
          mode: "builtin", // 'builtin' | 'openai'
          baseUrl: "https://api.openai.com/v1",
          model: "gpt-4o-mini",
          apiKey: ""
        };
      }
      return {
        mode: "builtin",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
        apiKey: "",
        ...JSON.parse(raw)
      };
    } catch (_err) {
      return { mode: "builtin", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", apiKey: "" };
    }
  }

  function saveAISettings(cfg) {
    try {
      localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(cfg));
    } catch (_err) {
      // ignore
    }
  }

  function fmtINR(n) {
    return "₹" + Math.round(Number(n || 0)).toLocaleString("en-IN");
  }

  // Safe recursive-descent math expression evaluator (no eval/Function)
  function safeEvalMath(expr) {
    const cleaned = String(expr).replace(/,/g, "").replace(/\^/g, "**");
    if (!/^[\d+\-*/().\s*]+$/.test(cleaned)) return null;
    const tokens = cleaned.match(/\d+(?:\.\d+)?|\*\*|[+\-*/()]/g);
    if (!tokens || !tokens.length) return null;
    let pos = 0;

    function parseExpr() {
      let left = parseTerm();
      while (tokens[pos] === "+" || tokens[pos] === "-") {
        const op = tokens[pos++];
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }
    function parseTerm() {
      let left = parsePow();
      while (tokens[pos] === "*" || tokens[pos] === "/") {
        const op = tokens[pos++];
        const right = parsePow();
        left = op === "*" ? left * right : right === 0 ? NaN : left / right;
      }
      return left;
    }
    function parsePow() {
      let left = parseUnary();
      if (tokens[pos] === "**") {
        pos++;
        const right = parsePow();
        left = Math.pow(left, right);
      }
      return left;
    }
    function parseUnary() {
      if (tokens[pos] === "-") { pos++; return -parseUnary(); }
      if (tokens[pos] === "+") { pos++; return parseUnary(); }
      if (tokens[pos] === "(") {
        pos++;
        const val = parseExpr();
        if (tokens[pos] !== ")") return NaN;
        pos++;
        return val;
      }
      const num = Number(tokens[pos++]);
      return Number.isFinite(num) ? num : NaN;
    }

    const val = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(val)) return null;
    return val;
  }

  function extractNumbers(text) {
    const matches = text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/g);
    return matches ? matches.map(Number) : [];
  }

  function buildSearchPool() {
    const labItems = [];
    (window.BComApp.ACCOUNTING_DATA?.auditItems || []).forEach((a) => {
      labItems.push({ topic: "Audit Challenge", difficulty: "Intermediate", q: a.entry, ansText: a.correctFix, exp: a.explanation });
    });
    (window.BComApp.BANKING_DATA?.advisoryScenarios || []).forEach((s) => {
      labItems.push({ topic: "Banking Advisory", difficulty: "Intermediate", q: `${s.title} ${s.prompt}`, ansText: s.options[s.correctIdx], exp: s.explanation });
    });
    (window.BComApp.CORPORATE_DATA?.crmLeads || []).forEach((l) => {
      labItems.push({ topic: "B2B Sales CRM", difficulty: "Intermediate", q: `${l.company} ${l.pitchQuestion}`, ansText: l.options[l.bestIdx], exp: "Value-based consultative B2B response." });
    });
    Object.values(window.BComApp.GOVERNMENT_DATA?.exams || {}).forEach((ex) => {
      (ex.questions || []).forEach((eq) => {
        labItems.push({ topic: eq.topic, difficulty: "Intermediate", q: eq.q, ansText: eq.opts[eq.ans], exp: eq.exp });
      });
    });
    (window.BComApp.GOVERNMENT_DATA?.cases || []).forEach((cs) => {
      (cs.questions || []).forEach((cq) => {
        labItems.push({ topic: cs.title, difficulty: "Intermediate", q: `${cs.scenario} ${cq.q}`, ansText: cq.opts[cq.ans], exp: cq.exp });
      });
    });
    (window.BComApp.TECH_DATA?.sapScenarios || []).forEach((sc) => {
      labItems.push({ topic: "SAP FICO", difficulty: "Intermediate", q: `${sc.stepTitle} ${sc.desc}`, ansText: `T-Code ${sc.tcode}, Doc Type ${sc.docType}, Dr Key ${sc.debitKey}, Cr Key ${sc.creditKey}`, exp: sc.explanation });
    });

    const bankItems = Object.values(window.BComApp.QUESTION_BANKS || {}).flat().map((item) => ({
      topic: item.topic,
      difficulty: item.difficulty,
      q: item.q,
      ansText: item.opts[item.ans],
      exp: item.exp
    }));
    return [...bankItems, ...labItems];
  }

  function formatSearchAnswer(item) {
    return `**Correct Answer:** ${item.ansText}\n- **Topic:** ${item.topic} (${item.difficulty})\n- **Explanation:** ${item.exp}`;
  }

  // Built-in Unlimited B.Com AI Knowledge & Solver Engine
  function runBuiltinAssistant(query) {
    const q = query.trim();
    const low = q.toLowerCase();
    const searchPool = buildSearchPool();

    // 0. Exact / direct question-bank match takes top priority so pasted questions are never hijacked
    const directMatch = low.length >= 16 && searchPool.find((item) => {
      const qLow = item.q.toLowerCase();
      return qLow === low || qLow.includes(low) || (qLow.length >= 20 && low.includes(qLow));
    });
    if (directMatch) {
      return formatSearchAnswer(directMatch);
    }

    // 1. Direct math expression if user typed e.g. "= 200 * 1.18" or "calculate (90-30)/45"
    const mathCandidate = q.replace(/^(=|calc|calculate|solve|compute)\s*/i, "").trim();
    if (/^[\d+\-*/().^\s,]+$/.test(mathCandidate) && /[\+\-\*\/\^]/.test(mathCandidate)) {
      const val = safeEvalMath(mathCandidate);
      if (val !== null) {
        return `**Exact Calculation Result**\n- Expression: \`${mathCandidate}\`\n- Output: **${Number(val.toFixed(4)).toLocaleString("en-IN")}**`;
      }
    }

    const sanitizedForNums = q
      .replace(/\b(fy\s*\d{4}(?:-\d{2,4})?|sec(?:tion)?\s*\d+[a-z]*(?:\(\d+\))?|gstr-?\d+[a-z]*|article\s*\d+|115bac|194[a-z]+|80[a-z]+|17\(5\))\b/gi, " ");
    const nums = extractNumbers(sanitizedForNums).filter((n) => Number.isFinite(n) && n > 0);
    const isStatutoryOrConceptQ = /\b(section|sec\s*\d+|gstr-?[1239]|article|which|stands?\s+for|not\s+allowed|penalty\s+applies|mandates?|exceeds|e-way\s+bill)\b/i.test(low) &&
      !/^(calc|calculate|compute|solve)\b/i.test(low);

    // 2. GST Calculation Solver
    if (low.includes("gst") && nums.length >= 1 && !isStatutoryOrConceptQ) {
      if (low.includes("itc") && nums.length >= 2) {
        const outGst = nums[0];
        const itc = nums[1];
        const net = Math.max(0, outGst - itc);
        return `**GSTR-3B Net Cash GST Computation**\n- Output GST Liability: **${fmtINR(outGst)}**\n- Eligible GSTR-2B ITC: **${fmtINR(itc)}**\n- Net Cash Payable = Output − ITC = **${fmtINR(net)}**`;
      }
      const amount = nums.reduce((a, b) => Math.max(a, b), 0);
      const rate = nums.find((x) => [5, 12, 18, 28].includes(x) && x !== amount) || 18;
      const gst = (amount * rate) / 100;
      return `**GST Breakdown (@ ${rate}%)**\n- Taxable Value: **${fmtINR(amount)}**\n- Total GST (${rate}%): **${fmtINR(gst)}** *(CGST ${fmtINR(gst / 2)} + SGST ${fmtINR(gst / 2)} for Intra-State, or IGST ${fmtINR(gst)} for Inter-State)*\n- Total Invoice Value: **${fmtINR(amount + gst)}**`;
    }

    // 3. Income Tax (New Regime Sec 115BAC FY 2024-25) Solver
    if ((low.includes("income tax") || low.includes("taxable") || low.includes("115bac") || low.includes("salary tax")) && nums.length >= 1 && !isStatutoryOrConceptQ) {
      const gross = Math.max(...nums);
      const stdDed = low.includes("salaried") || low.includes("salary") ? 75000 : 0;
      const taxable = Math.max(0, gross - stdDed);
      let slabTax = 0;
      if (taxable > 300000) slabTax += Math.min(400000, taxable - 300000) * 0.05;
      if (taxable > 700000) slabTax += Math.min(300000, taxable - 700000) * 0.10;
      if (taxable > 1000000) slabTax += Math.min(200000, taxable - 1000000) * 0.15;
      if (taxable > 1200000) slabTax += Math.min(300000, taxable - 1200000) * 0.20;
      if (taxable > 1500000) slabTax += (taxable - 1500000) * 0.30;
      if (taxable <= 700000) slabTax = 0; // Sec 87A rebate
      const cess = slabTax * 0.04;
      const total = slabTax + cess;
      return `**Income Tax Computation (New Regime Sec 115BAC, FY 2024-25)**\n- Gross Income: **${fmtINR(gross)}**${stdDed ? ` (Less Standard Deduction: ${fmtINR(stdDed)})` : ""}\n- Net Taxable Income: **${fmtINR(taxable)}**\n- Slab Tax${taxable <= 700000 ? " (Sec 87A Rebate Applied)" : ""}: **${fmtINR(slabTax)}**\n- Health & Education Cess (4%): **${fmtINR(cess)}**\n- **Total Tax Payable: ${fmtINR(total)}**`;
    }

    // 4. EMI / Loan / FOIR Solver
    if ((low.includes("emi") || low.includes("foir")) && nums.length >= 2) {
      if (low.includes("foir")) {
        const inc = Math.max(...nums);
        const emis = nums.filter((n) => n !== inc).reduce((a, b) => a + b, 0);
        const foir = (emis / inc) * 100;
        return `**FOIR Credit Appraisal**\n- Net Monthly Income: **${fmtINR(inc)}**\n- Total Monthly EMIs: **${fmtINR(emis)}**\n- **FOIR = ${foir.toFixed(2)}%** (${foir <= 50 ? "Within standard 50% bank norm — Healthy" : "Exceeds 50% threshold — High leverage risk"})`;
      }
      const P = Math.max(...nums);
      const rate = nums.find((x) => x > 1 && x <= 30 && x !== P) || 9.0;
      const months = nums.find((x) => x >= 12 && x <= 360 && x !== P && x !== rate) || 60;
      const r = rate / 12 / 100;
      const emi = r > 0 ? (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1) : P / months;
      return `**Loan EMI Computation**\n- Principal: **${fmtINR(P)}** | Rate: **${rate}% p.a.** | Tenure: **${months} months**\n- **Monthly EMI = ${fmtINR(emi)}**\n- Total Interest Outgo: **${fmtINR(emi * months - P)}**`;
    }

    // 5. EOQ / Break-Even Solver
    if (low.includes("eoq") && nums.length >= 3) {
      const [D, S, H] = nums;
      if (D > 0 && S > 0 && H > 0) {
        const eoq = Math.sqrt((2 * D * S) / H);
        return `**Economic Order Quantity (EOQ)**\n- Formula: \`√(2 × D × S / H)\`\n- Inputs: Demand D = ${D.toLocaleString("en-IN")}, Ordering Cost S = ₹${S}, Holding Cost H = ₹${H}\n- **Optimal EOQ = ${Math.round(eoq).toLocaleString("en-IN")} units**`;
      }
    }

    // 6. Reference Companies Lookup (only when asking about ratios, CAMEL, sector/company analysis, or short company query)
    const isTaxCreditQuestion = low.includes("input tax credit") || low.includes("gstr") || (low.includes("gst") && /\bitc\b/.test(low));
    const isCompanyAnalysisQuery = /\b(ratio|ratios|camel|working capital|leverage|analyze|analyse|sector|peer|balance sheet|fundamentals)\b/i.test(low) || q.split(/\s+/).length <= 5;
    const refSectors = window.BComApp.REFERENCE_COMPANIES || [];
    const matchedSector = !isTaxCreditQuestion && isCompanyAnalysisQuery && refSectors.find((s) =>
      s.sector.toLowerCase().includes(low) ||
      s.companies.some((c) => {
        const full = c.toLowerCase();
        const short = full.replace(/\s*ltd\.?|\(.*?\)/g, "").trim();
        return low.includes(short) ||
          (full.includes("tcs") && /\btcs\b/.test(low)) ||
          (full.includes("hul") && /\bhul\b/.test(low)) ||
          (full.includes("itc") && /\bitc\b/.test(low)) ||
          (full.includes("sbi") && /\bsbi\b/.test(low)) ||
          (full.includes("ntpc") && /\bntpc\b/.test(low)) ||
          (full.includes("ril") && (low.includes("reliance") || /\bril\b/.test(low))) ||
          (full.includes("l&t") && (low.includes("l&t") || low.includes("larsen")));
      })
    );
    if (matchedSector) {
      const sc = matchedSector.sampleCase;
      const cr = (sc.ca / sc.cl).toFixed(2);
      const qr = ((sc.ca - sc.inv) / sc.cl).toFixed(2);
      const de = (sc.debt / sc.eq).toFixed(2);
      const npm = ((sc.pat / sc.rev) * 100).toFixed(1);
      const roe = ((sc.pat / sc.eq) * 100).toFixed(1);
      return `**Sector Reference: ${matchedSector.sector}**\n- **Peer Group:** ${matchedSector.companies.join(", ")}\n- **Key Analytical Focus:** ${matchedSector.focus}\n- **Educational Case (${sc.company}):**\n  - Current Ratio: **${cr}x** | Quick Ratio: **${qr}x** | Debt/Equity: **${de}x**\n  - Net Profit Margin: **${npm}%** | ROE: **${roe}%**\n- *Insight:* ${sc.note}`;
    }

    // 7. Job Role Lookup (all 28 B.Com Roles)
    const roles = window.BComApp.ALL_ROLES || [];
    const isConceptQuery = /\b(t-?codes?|posting|journal|gst|tax|audit|ratio|formula|section|sec\s*\d+|credit risk|cost accounting|data analytics|eoq|roas|fcff|dcf)\b/.test(low);
    const hasRoleIntent = /\b(role|career|salary|cert|certification|roadmap|skill|become|job|pay|lpa|scope)\b/.test(low);
    const roleStopWords = new Set(["and", "the", "for", "officer", "executive", "manager", "assistant", "analyst", "specialist", "consultant", "trainee", "data", "bank", "cost", "credit", "business", "operations", "supply", "chain", "digital", "income"]);
    const matchedRole = !isConceptQuery && hasRoleIntent && roles.find((r) => {
      const titleLow = r.title.toLowerCase();
      if (low.includes(titleLow.split("(")[0].trim())) return true;
      const words = titleLow.split(/[\s/()]+/).filter((w) => w.length > 2 && !roleStopWords.has(w));
      return words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(low));
    });
    if (matchedRole) {
      return `**B.Com Role Guide: ${matchedRole.title}** (${matchedRole.deptName})\n- **Summary:** ${matchedRole.summary}\n- **Entry Pay:** **${matchedRole.salaryRange}** | **Work Style:** ${matchedRole.workStyle}\n- **Core Skills:** ${matchedRole.skills.join(", ")}\n- **Top Certifications / Exams:** ${matchedRole.certifications.join(" • ")}\n- **Career Roadmap:**\n${matchedRole.roadmap.map((s) => `  - *${s.stage}:* ${s.role} (**${s.pay}**)`).join("\n")}`;
    }

    // 8. Search across all 550 Practical Questions + Interactive Lab Scenarios and return ONE best correct answer
    const stop = new Set(["what", "is", "the", "in", "for", "how", "to", "a", "an", "of", "on", "and", "or", "with", "explain", "tell", "me", "about", "give", "correct", "answer", "compute", "calculate", "one"]);
    const tokens = low.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t.length >= 2 && !stop.has(t));
    if (tokens.length > 0) {
      let bestItem = null;
      let bestScore = 0;
      searchPool.forEach((item) => {
        const qLow = item.q.toLowerCase();
        const metaLow = `${item.topic} ${item.ansText} ${item.exp}`.toLowerCase();
        let score = 0;
        if (qLow === low) {
          score = 100000;
        } else if (low.length >= 12 && qLow.includes(low)) {
          score = 5000 + low.length;
        } else {
          tokens.forEach((t) => {
            if (qLow.includes(t)) score += 3;
            else if (metaLow.includes(t)) score += 1;
          });
        }
        if (score > bestScore) {
          bestScore = score;
          bestItem = item;
        }
      });
      if (bestItem && bestScore >= Math.min(3, tokens.length * 2)) {
        return formatSearchAnswer(bestItem);
      }
    }

    // 9. Helpful fallback covering everything available
    return `**SANTA — Unlimited AI Assistant (Always Active)**\nAsk any specific question or calculation to get **one direct correct answer**. Examples:\n- **Calculations:** \`Calculate 18% GST on 450000\`, \`Income tax on 1175000 salaried\`, \`FOIR income 120000 emi 48000\`, \`EOQ 10000 500 25\`\n- **26 Reference Companies:** \`Analyze TCS ratios\`, \`HDFC Bank CAMEL\`, \`HUL working capital\`, \`Maruti Suzuki leverage\`\n- **Concepts & Labs:** \`SAP FICO T-codes\`, \`Section 194J TDS\`, \`Section 129 GST penalty\`, \`Section 138 NI Act\`, \`CAG GFR audit\`\n- **28 Career Roles:** \`Salary & roadmap for Financial Analyst\``;
  }

  // Optional Live OpenAI / Open-Compatible Endpoint Call (if user enables OpenAI API or Local Ollama)
  async function callOpenAIEndpoint(cfg, messages) {
    const base = (cfg.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const headers = { "Content-Type": "application/json" };
    if (cfg.apiKey && cfg.apiKey.trim()) {
      headers["Authorization"] = `Bearer ${cfg.apiKey.trim()}`;
    }
    const resp = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: cfg.model || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are SANTA, an expert B.Com undergraduate AI assistant covering Accounting, GST/Income Tax, Banking/CAMEL/FOIR, Corporate HR/Sales/Supply Chain, Indian Government Exams (SSC CGL, RBI, RRB, State PSC, CAG), SAP FICO, Power BI, Digital Marketing, and DCF Financial Modeling. Always give ONE direct, exact correct answer first, followed by a concise explanation."
          },
          ...messages
        ],
        temperature: 0.1
      })
    });
    if (!resp.ok) {
      const errTxt = await resp.text();
      throw new Error(`HTTP ${resp.status}: ${errTxt.slice(0, 180)}`);
    }
    const data = await resp.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error("Empty response from endpoint.");
    return content;
  }

  function formatMarkdownLite(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\n/g, "<br/>");
  }

  function initAIAssistant() {
    const root = document.getElementById("ai-assistant-root");
    if (!root) return;
    const esc = window.BComApp.escapeHtml || ((s) => String(s || ""));

    let settings = loadAISettings();
    let isOpen = false;
    let showSettings = false;
    let isBusy = false;
    const history = [
      {
        role: "assistant",
        content: "Hi! I'm **SANTA** — your unlimited B.Com AI assistant. Ask me any accounting, GST/tax, banking CAMEL/FOIR, SAP FICO, DCF, govt exam, or career roadmap question for **one direct correct answer**—or connect an **OpenAI / Open LLM API** in Settings."
      }
    ];

    function render() {
      root.innerHTML = `
        <button class="ai-fab" id="ai-fab-btn" type="button" aria-label="Open SANTA AI Assistant">
          <span class="ai-fab-dot" aria-hidden="true"></span>
          <span>SANTA AI</span>
        </button>

        <aside class="ai-drawer ${isOpen ? "open" : ""}" id="ai-drawer" aria-label="SANTA AI Assistant" ${isOpen ? "" : "hidden"}>
          <div class="ai-drawer-head">
            <div>
              <strong>SANTA &mdash; Open AI Assistant</strong>
              <small>${settings.mode === "openai" ? `API: ${esc(settings.model)}` : "SANTA Unlimited Commerce AI"}</small>
            </div>
            <div style="display:flex;gap:0.35rem;">
              <button class="btn btn-sm btn-outline" id="ai-toggle-settings" type="button">${showSettings ? "Chat" : "API Settings"}</button>
              <button class="btn btn-sm btn-outline" id="ai-clear-chat" type="button">Clear</button>
              <button class="btn btn-sm btn-outline" id="ai-close-btn" type="button" aria-label="Close AI Assistant">&times;</button>
            </div>
          </div>

          ${showSettings ? `
            <div class="ai-settings-pane">
              <h3>AI Provider Configuration</h3>
              <p class="text-muted" style="font-size:0.83rem;">Use Built-in Unlimited Commerce AI (zero limits, offline-ready), or connect OpenAI / any open-source OpenAI-compatible server (Ollama, LM Studio, Groq, OpenRouter).</p>
              <div class="field-group" style="margin-top:0.75rem;">
                <label for="ai-cfg-mode">Assistant Engine</label>
                <select id="ai-cfg-mode">
                  <option value="builtin" ${settings.mode === "builtin" ? "selected" : ""}>Built-in Unlimited Commerce AI (Instant &amp; Free)</option>
                  <option value="openai" ${settings.mode === "openai" ? "selected" : ""}>OpenAI / Open-Compatible API Endpoint</option>
                </select>
              </div>
              <div class="field-group" style="margin-top:0.65rem;">
                <label for="ai-cfg-url">API Base URL</label>
                <input type="text" id="ai-cfg-url" value="${esc(settings.baseUrl)}" placeholder="https://api.openai.com/v1 or http://localhost:11434/v1" />
              </div>
              <div class="field-group" style="margin-top:0.65rem;">
                <label for="ai-cfg-model">Model Name</label>
                <input type="text" id="ai-cfg-model" value="${esc(settings.model)}" placeholder="gpt-4o-mini or llama3.1" />
              </div>
              <div class="field-group" style="margin-top:0.65rem;">
                <label for="ai-cfg-key">API Key (Stored locally in your browser only)</label>
                <input type="password" id="ai-cfg-key" value="${esc(settings.apiKey)}" placeholder="sk-... (optional for local Ollama)" />
              </div>
              <button class="btn btn-primary" id="ai-cfg-save" style="margin-top:0.9rem;width:100%;" type="button">Save AI Settings</button>
            </div>
          ` : `
            <div class="ai-quick-chips">
              <button type="button" class="ai-chip" data-q="Calculate 18% GST on 500000">18% GST on ₹5L</button>
              <button type="button" class="ai-chip" data-q="Income tax on 1175000 salaried">Income Tax ₹11.75L</button>
              <button type="button" class="ai-chip" data-q="Analyze TCS ratios">TCS Ratios</button>
              <button type="button" class="ai-chip" data-q="HDFC Bank CAMEL">HDFC CAMEL</button>
              <button type="button" class="ai-chip" data-q="SAP FICO T-codes">SAP T-Codes</button>
            </div>

            <div class="ai-messages" id="ai-messages">
              ${history.map((m, idx) => `
                <div class="ai-msg ${m.role}">
                  <div class="ai-msg-bubble">${formatMarkdownLite(m.content)}</div>
                  ${m.role === "assistant" ? `<button class="ai-copy-btn" data-copy="${idx}" type="button">Copy</button>` : ""}
                </div>
              `).join("")}
              ${isBusy ? `<div class="ai-msg assistant"><div class="ai-msg-bubble">Computing answer...</div></div>` : ""}
            </div>

            <form class="ai-input-bar" id="ai-chat-form">
              <input type="text" id="ai-prompt-input" placeholder="Ask any B.Com question, calculation, company, or role..." autocomplete="off" />
              <button class="btn btn-primary" type="submit" ${isBusy ? "disabled" : ""}>Send</button>
            </form>
          `}
        </aside>
      `;

      root.querySelector("#ai-fab-btn").addEventListener("click", () => {
        isOpen = !isOpen;
        render();
        if (isOpen && !showSettings) {
          const inp = root.querySelector("#ai-prompt-input");
          if (inp) inp.focus();
        }
      });

      const closeBtn = root.querySelector("#ai-close-btn");
      if (closeBtn) closeBtn.addEventListener("click", () => { isOpen = false; render(); });

      const setBtn = root.querySelector("#ai-toggle-settings");
      if (setBtn) setBtn.addEventListener("click", () => { showSettings = !showSettings; render(); });

      const clearBtn = root.querySelector("#ai-clear-chat");
      if (clearBtn) clearBtn.addEventListener("click", () => {
        history.splice(1);
        render();
      });

      if (showSettings) {
        root.querySelector("#ai-cfg-save").addEventListener("click", () => {
          settings = {
            mode: root.querySelector("#ai-cfg-mode").value,
            baseUrl: root.querySelector("#ai-cfg-url").value.trim() || "https://api.openai.com/v1",
            model: root.querySelector("#ai-cfg-model").value.trim() || "gpt-4o-mini",
            apiKey: root.querySelector("#ai-cfg-key").value.trim()
          };
          saveAISettings(settings);
          showSettings = false;
          window.BComApp.Toast(`AI Mode saved: ${settings.mode === "openai" ? settings.model : "Built-in Unlimited AI"}`);
          render();
        });
      } else {
        root.querySelectorAll(".ai-chip").forEach((ch) => {
          ch.addEventListener("click", () => submitPrompt(ch.dataset.q));
        });
        root.querySelectorAll(".ai-copy-btn").forEach((cb) => {
          cb.addEventListener("click", () => {
            const msg = history[Number(cb.dataset.copy)];
            if (msg && navigator.clipboard) {
              navigator.clipboard.writeText(msg.content).catch(() => {});
            }
            window.BComApp.Toast("Answer copied!");
          });
        });
        const form = root.querySelector("#ai-chat-form");
        if (form) {
          form.addEventListener("submit", (e) => {
            e.preventDefault();
            const val = root.querySelector("#ai-prompt-input").value.trim();
            if (val) submitPrompt(val);
          });
        }
        const msgBox = root.querySelector("#ai-messages");
        if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
      }
    }

    async function submitPrompt(text) {
      if (isBusy) return;
      history.push({ role: "user", content: text });

      if (settings.mode === "openai") {
        isBusy = true;
        render();
        try {
          const reply = await callOpenAIEndpoint(settings, history.slice(-10));
          history.push({ role: "assistant", content: reply });
        } catch (err) {
          const fallback = runBuiltinAssistant(text);
          history.push({
            role: "assistant",
            content: `*OpenAI/API endpoint unreachable (${err.message}) — falling back to Built-in Unlimited Commerce AI:*\n\n${fallback}`
          });
        } finally {
          isBusy = false;
          render();
        }
      } else {
        const reply = runBuiltinAssistant(text);
        history.push({ role: "assistant", content: reply });
        render();
      }
    }

    const headerTrigger = document.getElementById("header-ai-btn");
    if (headerTrigger) {
      headerTrigger.addEventListener("click", () => {
        isOpen = true;
        showSettings = false;
        render();
        const inp = root.querySelector("#ai-prompt-input");
        if (inp) inp.focus();
      });
    }

    window.BComApp.AIAssistant = {
      ask(q) {
        isOpen = true;
        showSettings = false;
        submitPrompt(q);
      },
      solve(q) {
        return runBuiltinAssistant(q);
      }
    };
    window.BComApp.SANTA = window.BComApp.AIAssistant;

    render();
  }

  document.addEventListener("DOMContentLoaded", initAIAssistant);
})();
