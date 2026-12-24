import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Lightweight, page-by-page PDF text & structure extractor for University of Calicut
 * B.Com Honours syllabus documents. Uses pdfjs-dist legacy build for Node.js compatibility.
 *
 * Usage:
 *   node server/scripts/extractSyllabusText.mjs --pdf docs/file.pdf --version 2024-25
 *   node server/scripts/extractSyllabusText.mjs --pdf docs/file.pdf --version 2024-25 --start 1 --end 5 --stdout
 */

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i += 1;
    }
  }
  return args;
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(filePath, "r");
  const buffer = Buffer.alloc(1024 * 1024);
  try {
    let bytesRead;
    while ((bytesRead = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
      hash.update(buffer.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest("hex");
}

function reconstructPageLines(textContent) {
  const rows = [];
  const Y_TOLERANCE = 2.5;

  for (const item of textContent.items) {
    if (!("str" in item)) continue;
    const raw = item.str;
    if (!raw) continue;
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;
    const w = item.width ?? 0;

    let row = rows.find((r) => Math.abs(r.y - y) <= Y_TOLERANCE);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({ x, w, str: raw });
  }

  // Top of page (higher Y) to bottom (lower Y)
  rows.sort((a, b) => b.y - a.y);

  const lines = [];
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    let line = "";
    let prevEnd = null;
    for (const part of row.items) {
      if (prevEnd !== null) {
        const gap = part.x - prevEnd;
        if (gap > 14) {
          line += " | ";
        } else if (gap > 2 && !line.endsWith(" ") && !part.str.startsWith(" ")) {
          line += " ";
        }
      }
      line += part.str;
      prevEnd = part.x + part.w;
    }
    const cleaned = line.replace(/\s+/g, " ").trim();
    if (cleaned) lines.push(cleaned);
  }

  return lines;
}

async function resolveOutline(doc, items, depth = 0, out = []) {
  if (!Array.isArray(items)) return out;
  for (const item of items) {
    let pageNo = null;
    try {
      let dest = item.dest;
      if (typeof dest === "string") {
        dest = await doc.getDestination(dest);
      }
      if (Array.isArray(dest) && dest[0]) {
        const idx = await doc.getPageIndex(dest[0]);
        pageNo = idx + 1;
      }
    } catch {
      pageNo = null;
    }
    out.push({
      depth,
      title: String(item.title || "").trim(),
      page: pageNo
    });
    if (Array.isArray(item.items) && item.items.length > 0) {
      await resolveOutline(doc, item.items, depth + 1, out);
    }
  }
  return out;
}

function detectCourseCodeHints(text) {
  // Matches typical University of Calicut FYUGP codes like COM1CJ101, ENG1FA101, COM5EJ301, etc.
  const regex = /\b[A-Z]{2,4}\d[A-Z]{1,3}\d{3}(?:\([A-Za-z0-9]+\))?\b/g;
  const matches = new Set(text.match(regex) || []);
  return [...matches].slice(0, 25);
}

function detectSectionHints(lines) {
  const hints = [];
  const pattern =
    /\b(TABLE OF CONTENTS|CONTENTS|INDEX|PROGRAMME STRUCTURE|PROGRAM STRUCTURE|SYLLABUS|SEMESTER\s+[IVX1-8]+|CREDIT DISTRIBUTION|EVALUATION|INTERNSHIP|PROJECT|MINOR|MAJOR|MULTIDISCIPLINARY|MDC|SKILL ENHANCEMENT|SEC|VALUE ADDED|VAC|ABILITY ENHANCEMENT|AEC|VOCATIONAL|ELECTIVE|DISCIPLINE SPECIFIC)\b/i;

  for (const line of lines.slice(0, 12)) {
    if (line.length <= 160 && pattern.test(line)) {
      hints.push(line);
    }
  }
  return hints.slice(0, 5);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const pdfArg = args.pdf;
  const version = args.version || "unknown";

  if (!pdfArg) {
    console.error("Usage: node server/scripts/extractSyllabusText.mjs --pdf <path> --version <label>");
    process.exit(1);
  }

  const pdfPath = path.resolve(pdfArg);
  if (!fs.existsSync(pdfPath)) {
    console.error(`PDF not found: ${pdfPath}`);
    process.exit(1);
  }

  // Import pdfjs-dist legacy build compatible with Node.js
  const pdfjsPath = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../node_modules/pdfjs-dist/legacy/build/pdf.mjs");
  const pdfjs = await import(pathToFileURL(pdfjsPath).href);

  const stat = fs.statSync(pdfPath);
  const sha256 = sha256File(pdfPath);
  const data = new Uint8Array(fs.readFileSync(pdfPath));

  const loadingTask = pdfjs.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0
  });
  const doc = await loadingTask.promise;

  let metadata = null;
  try {
    metadata = await doc.getMetadata();
  } catch {
    metadata = null;
  }

  let outline = [];
  try {
    const rawOutline = await doc.getOutline();
    outline = await resolveOutline(doc, rawOutline);
  } catch {
    outline = [];
  }

  const totalPages = doc.numPages;
  const startPage = Math.max(1, Number(args.start || 1));
  const endPage = Math.min(totalPages, Number(args.end || totalPages));
  const outDir = path.resolve(args.out || path.join("server/data/syllabus/_raw", version));
  const writeFiles = !args.stdout;

  if (writeFiles) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const jsonlPath = path.join(outDir, "pages.jsonl");
  const stream = writeFiles && !args["stats-only"] ? fs.createWriteStream(jsonlPath, { encoding: "utf8" }) : null;

  const lowTextPages = [];
  const tocCandidates = [];
  const courseCodePages = [];
  const sectionPages = [];
  let totalChars = 0;

  for (let pageNo = startPage; pageNo <= endPage; pageNo += 1) {
    const page = await doc.getPage(pageNo);
    const textContent = await page.getTextContent({ includeMarkedContent: false });
    const lines = reconstructPageLines(textContent);
    const text = lines.join("\n");
    const charCount = text.length;
    const isLowText = charCount < 80;
    totalChars += charCount;

    if (isLowText) {
      lowTextPages.push({ page: pageNo, charCount });
    }

    const headSample = lines.slice(0, 6).join(" | ");
    if (/table of contents|\bcontents\b|\bindex\b/i.test(headSample) && pageNo <= 30) {
      tocCandidates.push({ page: pageNo, preview: headSample.slice(0, 180) });
    }

    const codeHints = detectCourseCodeHints(text);
    if (codeHints.length > 0) {
      courseCodePages.push({ page: pageNo, count: codeHints.length, sample: codeHints.slice(0, 6) });
    }

    const secHints = detectSectionHints(lines);
    if (secHints.length > 0 && pageNo <= 60) {
      sectionPages.push({ page: pageNo, hints: secHints });
    }

    const record = {
      page: pageNo,
      charCount,
      lineCount: lines.length,
      isLowText,
      text
    };

    if (stream) {
      stream.write(`${JSON.stringify(record)}\n`);
    } else if (args.stdout) {
      console.log(`\n========== PAGE ${pageNo} / ${totalPages} (${charCount} chars) ==========`);
      console.log(text);
    }

    page.cleanup();
  }

  if (stream) {
    await new Promise((resolve, reject) => {
      stream.end(resolve);
      stream.on("error", reject);
    });
  }

  const indexData = {
    version,
    sourcePdf: path.relative(process.cwd(), pdfPath).replace(/\\/g, "/"),
    fileSizeBytes: stat.size,
    sha256,
    extractedAt: new Date().toISOString(),
    totalPages,
    extractedRange: { startPage, endPage },
    totalChars,
    avgCharsPerPage: Math.round(totalChars / Math.max(1, endPage - startPage + 1)),
    pdfInfo: metadata?.info || null,
    outlineCount: outline.length,
    outline: outline.slice(0, 200),
    lowTextPagesCount: lowTextPages.length,
    lowTextPages: lowTextPages.slice(0, 100),
    tocCandidates,
    earlySectionPages: sectionPages,
    courseCodePageCount: courseCodePages.length,
    courseCodePagesSummary: courseCodePages.slice(0, 40)
  };

  if (writeFiles) {
    fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify(indexData, null, 2), "utf8");
    console.log(
      JSON.stringify(
        {
          ok: true,
          version,
          totalPages,
          extractedRange: indexData.extractedRange,
          totalChars,
          avgCharsPerPage: indexData.avgCharsPerPage,
          lowTextPagesCount: indexData.lowTextPagesCount,
          outlineCount: indexData.outlineCount,
          tocCandidates: indexData.tocCandidates.length,
          courseCodePageCount: indexData.courseCodePageCount,
          outDir: path.relative(process.cwd(), outDir).replace(/\\/g, "/")
        },
        null,
        2
      )
    );
  }

  if (typeof doc.destroy === "function") {
    await doc.destroy();
  } else if (typeof loadingTask.destroy === "function") {
    await loadingTask.destroy();
  }
}

main().catch((err) => {
  console.error("Extraction failed:", err);
  process.exit(1);
});
