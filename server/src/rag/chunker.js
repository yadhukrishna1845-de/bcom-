/**
 * Document cleaning & table-aware Markdown chunker for SANTA AI RAG ingestion.
 * Guarantees markdown tables remain intact inside chunks and preserves academic metadata.
 */

export function parseFrontmatter(rawText) {
  const normalized = String(rawText || "").replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: normalized };
  }
  const meta = {};
  for (const line of match[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (key) meta[key] = val;
  }
  return { meta, body: match[2] };
}

export function cleanDocumentText(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Splits a markdown body into logical structural blocks where every markdown table
 * is kept as one atomic block so tables are never fragmented mid-row.
 */
export function splitIntoAtomicBlocks(body) {
  const lines = cleanDocumentText(body).split("\n");
  const blocks = [];
  let current = [];
  let inTable = false;
  let activeHeading = "";

  const flush = () => {
    const joined = current.join("\n").trim();
    if (joined) {
      blocks.push({ heading: activeHeading, text: joined, isTable: inTable });
    }
    current = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const looksLikeTableRow = trimmed.startsWith("|") && trimmed.endsWith("|");

    if (/^#{1,3}\s+/.test(trimmed)) {
      flush();
      inTable = false;
      activeHeading = trimmed.replace(/^#{1,3}\s+/, "").trim();
      current.push(line);
      continue;
    }

    if (looksLikeTableRow && !inTable) {
      flush();
      inTable = true;
      current.push(line);
      continue;
    }

    if (inTable && !looksLikeTableRow) {
      flush();
      inTable = false;
    }

    if (!trimmed && !inTable) {
      flush();
      continue;
    }

    current.push(line);
  }

  flush();
  return blocks;
}

export function chunkDocument({
  sourceId,
  title,
  module = "general",
  topic = "",
  level = "UG",
  jurisdictionOrStandard = "India / Commercia Curriculum",
  effectiveYear = "2024-25",
  route = "/",
  rawText,
  maxChunkChars = 950
}) {
  const { meta, body } = parseFrontmatter(rawText);
  const resolved = {
    sourceId: meta.source_id || sourceId,
    title: meta.title || title || sourceId,
    module: meta.module || module,
    topic: meta.topic || topic || meta.title || title,
    level: meta.level || level,
    jurisdictionOrStandard: meta.jurisdiction_or_standard || jurisdictionOrStandard,
    effectiveYear: meta.effective_year || effectiveYear,
    route: meta.route || route
  };

  const blocks = splitIntoAtomicBlocks(body);
  const chunks = [];
  let buffer = "";
  let currentHeading = resolved.title;

  const pushChunk = (content, heading) => {
    const cleaned = content.trim();
    if (!cleaned) return;
    const chunkIdx = chunks.length;
    chunks.push({
      chunkId: `${resolved.sourceId}#${chunkIdx}`,
      sourceId: resolved.sourceId,
      title: heading && heading !== resolved.title ? `${resolved.title} — ${heading}` : resolved.title,
      module: resolved.module,
      topic: resolved.topic,
      level: resolved.level,
      jurisdictionOrStandard: resolved.jurisdictionOrStandard,
      effectiveYear: resolved.effectiveYear,
      route: resolved.route,
      content: cleaned
    });
  };

  for (const block of blocks) {
    if (block.heading && block.heading !== currentHeading && buffer.trim()) {
      pushChunk(buffer, currentHeading);
      buffer = "";
      currentHeading = block.heading;
    } else if (block.heading) {
      currentHeading = block.heading;
    }

    // Keep tables whole even if longer than maxChunkChars
    if (block.isTable) {
      if (buffer && buffer.length + block.text.length + 2 > Math.max(maxChunkChars * 2.1, 2000)) {
        pushChunk(buffer, currentHeading);
        buffer = block.text;
      } else {
        buffer = buffer ? `${buffer}\n\n${block.text}` : block.text;
      }
      continue;
    }

    if (buffer && buffer.length + block.text.length + 2 > maxChunkChars) {
      pushChunk(buffer, currentHeading);
      buffer = block.text;
    } else {
      buffer = buffer ? `${buffer}\n\n${block.text}` : block.text;
    }
  }

  pushChunk(buffer, currentHeading);
  return chunks;
}
