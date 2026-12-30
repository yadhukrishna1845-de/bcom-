/**
 * Hybrid BM25-weighted TF-IDF + Metadata/Route RAG Retriever for SANTA AI.
 * Enforces minimum grounding confidence so missing/out-of-scope queries abstain safely.
 */

const STOPWORDS = new Set([
  "the", "is", "at", "which", "on", "a", "an", "and", "or", "for", "to", "in", "of",
  "with", "what", "how", "why", "when", "where", "can", "i", "me", "my", "you", "do",
  "does", "are", "this", "that", "it", "from", "by", "as", "be", "if", "about", "explain",
  "tell", "please", "help", "check", "calculate", "compute"
]);

const COMMERCE_SYNONYMS = {
  "b/s": ["balance", "sheet"],
  "bs": ["balance", "sheet"],
  "p&l": ["profit", "loss", "income", "statement"],
  "pl": ["profit", "loss", "income", "statement"],
  "ccc": ["cash", "conversion", "cycle", "dio", "dso", "dpo"],
  "eoq": ["economic", "order", "quantity", "inventory"],
  "rop": ["reorder", "point", "inventory"],
  "slm": ["straight", "line", "depreciation"],
  "wdv": ["written", "down", "value", "depreciation"],
  "115bac": ["section", "115bac", "new", "regime", "tax", "slab"],
  "87a": ["section", "87a", "rebate", "700000"],
  "itc": ["input", "tax", "credit", "gst"],
  "gst": ["cgst", "sgst", "igst", "cbic"],
  "camel": ["capital", "asset", "management", "earnings", "liquidity", "bank"],
  "crar": ["capital", "adequacy", "bank"],
  "gnpa": ["asset", "quality", "bank", "npa"],
  "epf": ["payroll", "epfo", "ceiling", "provident"],
  "esi": ["payroll", "esic", "insurance"],
  "foir": ["fixed", "obligation", "income", "emi", "loan"],
  "ltv": ["loan", "value", "property"],
  "dcf": ["3-statement", "three-statement", "financial", "model"],
  "evolution": ["industry", "evolution", "1.0", "2.0", "3.0", "4.0", "5.0", "6.0"],
  "companies": ["company", "companies"],
  "compare": ["compare", "comparison", "peer"],
  "comparison": ["compare", "comparison", "peer"],
  "ratios": ["ratio", "ratios"],
  "labs": ["lab", "labs"],
  "roles": ["role", "roles"]
};

export function tokenizeForSearch(text) {
  const rawTokens = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9.&/\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const tokens = [];
  for (const tok of rawTokens) {
    if (tok.length <= 1) continue;
    if (COMMERCE_SYNONYMS[tok]) {
      tokens.push(tok, ...COMMERCE_SYNONYMS[tok]);
    } else if (!STOPWORDS.has(tok)) {
      tokens.push(tok);
    }
  }
  return tokens;
}

export function createRagRetriever(db, { minGroundingScore = 2.1 } = {}) {
  let cachedCount = -1;
  let indexedDocs = [];
  let idfMap = new Map();
  let avgDocLen = 60;

  function ensureIndexLoaded() {
    const cnt = db.prepare("SELECT COUNT(*) AS cnt FROM knowledge_chunks").get()?.cnt || 0;
    if (cnt === cachedCount && indexedDocs.length === cnt) return;

    const rows = db.prepare("SELECT * FROM knowledge_chunks").all();
    cachedCount = rows.length;
    idfMap = new Map();
    const df = new Map();
    let totalLen = 0;

    indexedDocs = rows.map((row) => {
      const bodyTokens = tokenizeForSearch(row.content);
      const headerTokens = tokenizeForSearch(`${row.title} ${row.topic} ${row.module} ${row.route}`);
      const allTokens = [...headerTokens, ...headerTokens, ...bodyTokens];
      totalLen += allTokens.length;

      const tf = new Map();
      const seen = new Set();
      for (const t of allTokens) {
        tf.set(t, (tf.get(t) || 0) + 1);
        seen.add(t);
      }
      for (const t of seen) {
        df.set(t, (df.get(t) || 0) + 1);
      }

      return {
        chunkId: row.chunk_id,
        sourceId: row.source_id,
        title: row.title,
        module: row.module,
        topic: row.topic,
        level: row.level,
        jurisdictionOrStandard: row.jurisdiction_or_standard,
        effectiveYear: row.effective_year,
        route: row.route,
        content: row.content,
        len: allTokens.length,
        tf
      };
    });

    const N = Math.max(1, indexedDocs.length);
    avgDocLen = Math.max(1, totalLen / N);
    for (const [term, freq] of df.entries()) {
      idfMap.set(term, Math.log(1 + (N - freq + 0.5) / (freq + 0.5)));
    }
  }

  return {
    retrieve(query, { context = {}, intent = "theory_qa", topK = 4 } = {}) {
      ensureIndexLoaded();
      const contextBoostText = [
        context.labName || "",
        context.labId ? context.labId.replace(/-/g, " ") : "",
        context.companyName || "",
        context.task || ""
      ]
        .filter(Boolean)
        .join(" ");

      const rawQ = String(query || "").trim();
      const isGreeting = /^(hi|hello|hey|namaste|good (morning|afternoon|evening)|how are you|thanks|thank you)[!.?\s]*$/i.test(rawQ);
      const effectiveQuery = isGreeting
        ? "Commercia Practice Labs Departments Company Library Navigation"
        : contextBoostText && (intent === "practice_lab_tutor" || rawQ.split(/\s+/).length <= 7)
        ? `${rawQ} ${contextBoostText}`
        : rawQ;

      const qTokens = tokenizeForSearch(effectiveQuery);
      if (qTokens.length === 0 || indexedDocs.length === 0) {
        return { chunks: [], citations: [], topScore: 0, grounded: false };
      }

      const uniqueQ = [...new Set(qTokens)];
      const k1 = 1.4;
      const b = 0.65;
      const ctxPage = String(context.page || "").toLowerCase();
      const ctxLab = String(context.labId || "").toLowerCase();

      const scored = [];
      const reqVer = String(context.syllabusVersion || "").trim();
      const targetSylMod = reqVer.includes("2024-25")
        ? "syllabus-2024-25"
        : reqVer.includes("2026-27")
        ? "syllabus-2026-27"
        : "";
      const blockedSylMod =
        targetSylMod === "syllabus-2024-25"
          ? "syllabus-2026-27"
          : targetSylMod === "syllabus-2026-27"
          ? "syllabus-2024-25"
          : "";

      for (const doc of indexedDocs) {
        // Strict syllabus version isolation: never leak other admission batch's syllabus
        if (blockedSylMod && doc.module === blockedSylMod) continue;

        let score = 0;
        let matchedTerms = 0;

        for (const term of uniqueQ) {
          const tf = doc.tf.get(term) || 0;
          if (tf <= 0) continue;
          matchedTerms += 1;
          const idf = idfMap.get(term) || 1;
          const denom = tf + k1 * (1 - b + (b * doc.len) / avgDocLen);
          score += idf * ((tf * (k1 + 1)) / denom);
        }

        if (matchedTerms === 0) continue;

        // Intent & page alignment bonuses
        if (ctxPage && ctxPage !== "/" && doc.route && ctxPage.startsWith(doc.route.toLowerCase())) {
          score += 2.2;
        }
        if (ctxLab && doc.sourceId.includes(ctxLab.toUpperCase())) {
          score += 2.8;
        }
        if (intent === "platform_navigation" && doc.module === "navigation") {
          score += 6.0;
        }
        if (intent === "career_guidance" && doc.module === "career") {
          score += 1.2;
        }
        if (intent === "practice_lab_tutor" && (doc.module === "labs" || doc.module === "accounting")) {
          score += 1.0;
        }

        scored.push({ ...doc, score: Number(score.toFixed(3)), matchedTerms });
      }

      scored.sort((a, bDoc) => bDoc.score - a.score);

      // Deduplicate by chunkId & cap per source_id to max 2 chunks so results stay diverse
      const perSourceCount = new Map();
      const selected = [];
      for (const item of scored) {
        const cnt = perSourceCount.get(item.sourceId) || 0;
        if (cnt >= 2) continue;
        perSourceCount.set(item.sourceId, cnt + 1);
        selected.push(item);
        if (selected.length >= topK) break;
      }

      const topScore = selected[0]?.score || 0;
      const grounded = topScore >= minGroundingScore;

      const citationsMap = new Map();
      for (const ch of selected) {
        if (!citationsMap.has(ch.sourceId)) {
          citationsMap.set(ch.sourceId, {
            sourceId: ch.sourceId,
            title: ch.title.split(" — ")[0],
            module: ch.module,
            jurisdictionOrStandard: ch.jurisdictionOrStandard,
            effectiveYear: ch.effectiveYear,
            route: ch.route
          });
        }
      }

      return {
        chunks: selected,
        citations: [...citationsMap.values()],
        topScore,
        grounded
      };
    }
  };
}
