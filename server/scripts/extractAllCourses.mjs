/**
 * Complete Syllabus Extractor for University of Calicut B.Com Honours
 * Processes BOTH 2024-25 (438 pp) and 2026-27 (459 pp) independently from _raw/{version}/pages.jsonl.
 *
 * Outputs (strictly version-isolated):
 *   server/data/syllabus/{version}/programme_meta.json
 *   server/data/syllabus/{version}/online_courses.json
 *   server/data/syllabus/{version}/model_question_papers.json
 *   server/data/syllabus/{version}/appendices.json
 *   server/data/syllabus/{version}/courses/_index.json
 *   server/data/syllabus/{version}/courses/by_category/*.json
 *   server/data/syllabus/{version}/courses/records/*.json
 *   server/data/syllabus/{version}/courses/extraction_report.{json,md}
 * Plus cross-version diff:
 *   server/data/syllabus/version_diff_report.json
 *
 * Run: node server/scripts/extractAllCourses.mjs
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SYLLABUS_ROOT = path.resolve(ROOT, "server/data/syllabus");

const VERSION_CONFIGS = [
  {
    version: "2024-25",
    code: "uoc-bcom-hons-2024-25",
    pdfName: "docs/2025-03-10 14_41_05_syl2198.pdf",
    bodyStartPage: 54,
    bodyEndPage: 366,
    onlineStartPage: 367,
    modelQpStartPage: 368,
    modelQpEndPage: 433,
    appendixStartPage: 434,
    appendixEndPage: 438,
    guidelinePages: {
      COM6CJ349: [35, 36, 37, 38],
      COM8CJ449: [39, 40, 41, 42],
      COM8CJ499: [43, 44, 45, 46]
    }
  },
  {
    version: "2026-27",
    code: "uoc-bcom-hons-2026-27",
    pdfName: "docs/2026-05-05 12_02_48_syl2538.pdf",
    bodyStartPage: 54,
    bodyEndPage: 392,
    onlineStartPage: 393,
    modelQpStartPage: 394,
    modelQpEndPage: 454,
    appendixStartPage: 455,
    appendixEndPage: 459,
    guidelinePages: {
      COM6CJ349: [36, 37, 38, 39],
      COM8CJ449: [40, 41, 42, 43],
      COM8CJ499: [43, 44, 45, 46, 47]
    }
  }
];

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf8");
}

function loadPages(version) {
  const file = path.join(SYLLABUS_ROOT, "_raw", version, "pages.jsonl");
  return fs
    .readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

function cleanPageFooter(line) {
  const trimmed = line.trim();
  if (!trimmed) return "";
  if (/^Page\s+\d+\s+of\s+\d+$/i.test(trimmed)) return "";
  if (/^\d{1,3}$/.test(trimmed)) return "";
  return trimmed;
}

/**
 * Deduplicate exact consecutive doubled/tripled faux-bold PDF spans
 * e.g. "UNIVERSITY OF CALICUTUNIVERSITY OF CALICUT" -> "UNIVERSITY OF CALICUT"
 */
function cleanFauxBold(str) {
  if (!str) return "";
  let s = String(str).replace(/\u00a0/g, " ").trim();
  // Remove exact tripled substring (>= 12 chars)
  s = s.replace(/(.{12,}?)\1\1/g, "$1");
  // Remove exact doubled substring (>= 12 chars)
  s = s.replace(/(.{12,}?)\1/g, "$1");
  return s.replace(/\s+/g, " ").trim();
}

function normalizeCode(raw) {
  return String(raw || "")
    .replace(/\s+/g, "")
    .toUpperCase()
    .replace(/^COP(?=\d)/, "COM");
}

function baseCode(code) {
  return normalizeCode(code).replace(/\(\d+\)$/, "");
}

function buildCatalogMap(structure) {
  const map = new Map();
  const add = (item, category, extra = {}) => {
    if (!item || !item.courseCode) return;
    const norm = normalizeCode(item.courseCode);
    const entry = {
      courseCode: norm,
      title: item.title || item.courseTitle || "",
      category,
      semester: item.semester ?? extra.semester ?? null,
      credits: item.credits ?? null,
      totalHours: item.totalHours ?? null,
      hoursPerWeek: item.hoursPerWeek ?? null,
      specializationOrGroup: extra.specializationOrGroup || null
    };
    map.set(norm, entry);
    map.set(baseCode(norm), map.get(baseCode(norm)) || entry);
  };

  for (const sem of structure.semesters || []) {
    for (const slot of sem.slots || []) {
      if (slot.courseCode) {
        add(slot, slot.category || "MAJOR", { semester: sem.semester });
      }
    }
  }
  for (const grp of structure.majorElectiveSpecializations || []) {
    for (const c of grp.courses || []) {
      add(c, "MAJOR_ELECTIVE", { specializationOrGroup: `${grp.code || grp.id}: ${grp.name}` });
    }
  }
  for (const c of structure.majorElectivesNoSpecialization || []) {
    add(c, "MAJOR_ELECTIVE", { specializationOrGroup: "No Specialization" });
  }
  for (const mg of structure.minorGroups || []) {
    const cat = mg.isVocational ? "VOCATIONAL_MINOR" : "MINOR";
    for (const sg of mg.subGroups || []) {
      for (const c of sg.courses || []) {
        add(c, cat, { specializationOrGroup: `${sg.code || sg.label}: ${sg.title || sg.name || ""}`.trim() });
      }
    }
  }
  for (const [k, list] of Object.entries(structure.foundationCourses || {})) {
    const cat = k.startsWith("VAC") ? "VAC" : k;
    for (const c of list || []) {
      add(c, cat);
    }
  }
  return map;
}

function categoryKey(cat) {
  const c = String(cat || "").toUpperCase();
  if (c.includes("ELECTIVE")) return "major_elective";
  if (c.includes("VOCATIONAL")) return "vocational_minor";
  if (c.includes("MINOR")) return "minor";
  if (c.includes("SEC") || c.includes("SKILL")) return "sec";
  if (c.includes("VAC") || c.includes("VALUE")) return "vac";
  if (c.includes("MDC") || c.includes("MULTI")) return "mdc";
  if (c.includes("INTERN") || c.includes("PROJECT")) return "internship_project";
  return "major";
}

function parseRomanSem(val) {
  if (!val) return null;
  const s = String(val).trim().toUpperCase();
  if (/^\d+$/.test(s)) return Number(s);
  const map = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 };
  return map[s] || null;
}

function extractProgrammeMeta(pages, version) {
  const textUpTo10 = pages
    .filter((p) => p.page >= 1 && p.page <= 10)
    .map((p) => ({ page: p.page, text: cleanFauxBold(p.text) }));

  const findSectionLines = (startRe, endRe, maxPages = 10) => {
    const lines = [];
    let collecting = false;
    let startPage = null;
    let endPage = null;
    for (const p of textUpTo10) {
      if (p.page > maxPages) break;
      const rawLines = p.text.split(/(?<=\.)\s+(?=[A-Z]|PO\s?\d|PSO\s?\d|\d+\.)|\n/).map((x) => x.trim()).filter(Boolean);
      for (const line of rawLines) {
        if (!collecting && startRe.test(line)) {
          collecting = true;
          startPage = p.page;
          continue;
        }
        if (collecting && endRe && endRe.test(line)) {
          endPage = p.page;
          return { lines, startPage, endPage };
        }
        if (collecting) {
          lines.push(line);
          endPage = p.page;
        }
      }
    }
    return { lines, startPage, endPage };
  };

  // Extract PO & PSO accurately from raw lines
  const po = [];
  const pso = [];
  const rawEarly = pages.filter((p) => p.page >= 5 && p.page <= 8);
  let mode = null;
  let poPage = null;
  let psoPage = null;
  for (const p of rawEarly) {
    for (const rawLine of p.text.split("\n")) {
      const line = cleanPageFooter(cleanFauxBold(rawLine));
      if (!line) continue;
      if (/PROGRAMME\s+OUTCOMES\s*\(PO\)/i.test(line)) {
        mode = "po";
        poPage = p.page;
        continue;
      }
      if (/PROGRAMME\s+SPECIFIC\s+OUTCOMES\s*\(PSO\)/i.test(line)) {
        mode = "pso";
        psoPage = p.page;
        continue;
      }
      if (/^(1\.\s*Short|2\.\s*Scope|3\.\s*Eligibility|4\.\s*Duration|SHORT TITLE)/i.test(line)) {
        mode = null;
        continue;
      }
      if (mode === "po") {
        const m = line.match(/^(PO\s*\d+)\s*\|?\s*(.+)$/i) || line.match(/^(.+?)\s*\|\s*(PO\s*\d+)$/i);
        if (m) {
          const code = /PO/i.test(m[1]) ? m[1].replace(/\s+/g, "") : m[2].replace(/\s+/g, "");
          const statement = /PO/i.test(m[1]) ? m[2] : m[1];
          po.push({ code: code.toUpperCase(), statement: statement.replace(/\|/g, " ").trim(), pdfPage: p.page });
        } else if (po.length > 0 && !/At the end of/i.test(line)) {
          po[po.length - 1].statement = `${po[po.length - 1].statement} ${line.replace(/\|/g, " ").trim()}`.trim();
        }
      } else if (mode === "pso") {
        const m = line.match(/^(PSO\s*\d+)\s*\|?\s*(.+)$/i) || line.match(/^(.+?)\s*\|\s*(PSO\s*\d+)$/i);
        if (m) {
          const code = /PSO/i.test(m[1]) ? m[1].replace(/\s+/g, "") : m[2].replace(/\s+/g, "");
          const statement = /PSO/i.test(m[1]) ? m[2] : m[1];
          pso.push({ code: code.toUpperCase(), statement: statement.replace(/\|/g, " ").trim(), pdfPage: p.page });
        } else if (pso.length > 0 && !/At the end of/i.test(line) && !/^PSO\s*\d+$/i.test(line)) {
          pso[pso.length - 1].statement = `${pso[pso.length - 1].statement} ${line.replace(/\|/g, " ").trim()}`.trim();
        } else if (/^PSO\s*\d+$/i.test(line)) {
          pso.push({ code: line.replace(/\s+/g, "").toUpperCase(), statement: "", pdfPage: p.page });
        }
      }
    }
  }

  // Extract Preface & Features text blocks
  const p5 = pages.find((p) => p.page === 5)?.text || "";
  const p6 = pages.find((p) => p.page === 6)?.text || "";
  const orderText = (pages.find((p) => p.page === 1)?.text || "") + "\n" + (pages.find((p) => p.page === 2)?.text || "");
  const coverText = pages.find((p) => p.page === 3)?.text || "";

  const prefaceLines = [];
  const featureLines = [];
  let earlySection = null;
  for (const raw of (p5 + "\n" + p6).split("\n")) {
    const line = cleanPageFooter(cleanFauxBold(raw));
    if (!line) continue;
    if (/^PREFACE/i.test(line)) { earlySection = "preface"; continue; }
    if (/^FEATURES\s+OF/i.test(line)) { earlySection = "features"; continue; }
    if (/^PROGRAMME\s+OUTCOMES/i.test(line)) { earlySection = null; break; }
    if (earlySection === "preface") prefaceLines.push(line);
    if (earlySection === "features") featureLines.push(line);
  }

  return {
    versionLabel: version,
    universityOrderExcerpt: cleanFauxBold(orderText).slice(0, 2600),
    coverHeaderExcerpt: cleanFauxBold(coverText).slice(0, 400),
    preface: prefaceLines.join(" ").trim(),
    features: featureLines.join(" ").trim(),
    programmeOutcomes: po,
    programmeSpecificOutcomes: pso,
    sourcePages: {
      orderPages: [1, 2],
      coverPage: 3,
      indexPage: 4,
      prefaceAndFeaturesPages: [5, 6],
      poPage,
      psoPage
    },
    earlyRegulationSummary: findSectionLines(/Short title/i, /Programme Structure/i, 10).lines.slice(0, 12)
  };
}

function parseModulesFromLines(lines) {
  const modules = [];
  let currentMod = null;
  let inTable = false;
  let romanQueue = 0;
  const ROMANS = ["I", "II", "III", "IV", "V", "VI"];

  const flushMod = () => {
    if (currentMod) {
      currentMod.title = cleanFauxBold(currentMod.title).replace(/\s*\|\s*/g, " ").trim();
      modules.push(currentMod);
      currentMod = null;
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = cleanPageFooter(cleanFauxBold(lines[i]));
    if (!line) continue;

    if (/^(Reference|Suggested Reading|Books for Reference|Textbooks|Recommended Books|Core Readings|Reading List|Note:\s*The course|Note:\s*Open)/i.test(line)) {
      if (/^(Reference|Suggested Reading|Books for Reference|Textbooks|Recommended Books|Core Readings|Reading List)/i.test(line)) {
        flushMod();
        break;
      }
    }
    if (/^(Mod\s+Unit\s+Content|Module\s*\|?\s*Unit\s*\|?\s*Content|Detailed\s+Syllabus|CONTENT$)/i.test(line)) {
      inTable = true;
      continue;
    }
    if (/^(ule\s*\|?\s*\d{2,3}|Total\s*\|?\s*\d{2,3}|Internal\s+Assessment|External\s+Assessment|\*\s*-\s*Remember|#\s*-\s*Factual)/i.test(line)) {
      continue;
    }

    if (!inTable) {
      // Also enter table on first Roman+title or Title+Hrs+Marks row
      if (!/^(?:Module\s+)?(I|II|III|IV|V)\b/i.test(line) && !/^[A-Za-z][^|]{4,80}\s+\d{1,2}\s+\d{1,2}$/.test(line)) {
        continue;
      }
      inTable = true;
    }

    // Pattern 1: "Title of Module 11 17" (table header row where Roman numeral is vertically centered)
    const pTitleHrsMarks = line.match(/^([A-Za-z][A-Za-z0-9 &/,–—\-():']{3,95}?)\s*\|?\s+(\d{1,2})\s*\|?\s+(\d{1,2})$/);
    if (
      pTitleHrsMarks &&
      Number(pTitleHrsMarks[2]) >= 3 &&
      Number(pTitleHrsMarks[2]) <= 45 &&
      Number(pTitleHrsMarks[3]) >= 5 &&
      Number(pTitleHrsMarks[3]) <= 40 &&
      !/^(Unit|Total|Hrs|Marks|Internal|External)/i.test(pTitleHrsMarks[1]) &&
      !/(?:^|\s)\d{1,2}\s+\d{1,2}\s+\d{1,2}$/.test(line)
    ) {
      flushMod();
      const modNo = ROMANS[Math.min(romanQueue, ROMANS.length - 1)];
      romanQueue += 1;
      const t = pTitleHrsMarks[1].replace(/^(?:Module\s+)?(?:I|II|III|IV|V|VI)\s*[-–:.|]?\s*/i, "").trim();
      currentMod = {
        moduleNo: modNo,
        title: t || `Module ${modNo}`,
        hours: Number(pTitleHrsMarks[2]),
        marks: Number(pTitleHrsMarks[3]),
        isOpenEnded: /open[\s-]*ended|practicum/i.test(t),
        units: []
      };
      continue;
    }

    // Pattern 2: Open-Ended Module header
    if (/^(?:(?:V|VI|5|6)\s*\|?\s*)?Open[\s-]*Ended\s+Module/i.test(line) || /Practicum\s*\/?\s*Open[\s-]*Ended/i.test(line)) {
      flushMod();
      const mHrs = line.match(/(\d{1,2})\s*$/);
      currentMod = {
        moduleNo: "V",
        title: line.replace(/^[V|5\s]+/, "").trim() || "Open Ended Module",
        hours: mHrs ? Number(mHrs[1]) : 30,
        marks: null,
        isOpenEnded: true,
        units: []
      };
      romanQueue = 5;
      continue;
    }

    // Pattern 3: Explicit "Module I ..." or "I | Title"
    const mHead = line.match(/^Module\s*[-–:]?\s*(I|II|III|IV|V|VI|1|2|3|4|5|6)\s*[-–:.|]?\s*(.*)$/i);
    if (mHead) {
      const romanMap = { "1": "I", "2": "II", "3": "III", "4": "IV", "5": "V", "6": "VI" };
      const modNo = romanMap[mHead[1].toUpperCase()] || mHead[1].toUpperCase();
      flushMod();
      romanQueue = Math.max(romanQueue, ROMANS.indexOf(modNo) + 1);
      const t = (mHead[2] || "").replace(/\|/g, " ").trim();
      currentMod = {
        moduleNo: modNo,
        title: t || `Module ${modNo}`,
        hours: null,
        marks: null,
        isOpenEnded: /open[\s-]*ended/i.test(t),
        units: []
      };
      continue;
    }

    // Skip standalone Roman numerals printed mid-table
    if (/^(I|II|III|IV|V|VI)$/.test(line)) continue;
    // Strip leading Roman numeral + pipe (e.g. "II | 7 ...")
    const cleanedLine = line.replace(/^(I|II|III|IV|V|VI)\s*\|\s*/, "");

    // Unit row inside current module
    if (currentMod) {
      const uMatch = cleanedLine.match(/^(\d{1,2})\s*[\|.)]?\s+(.+?)(?:\s*\|\s*(\d{1,2}))?$/);
      if (uMatch && uMatch[2].length >= 4 && !/^\d+$/.test(uMatch[2].trim()) && Number(uMatch[1]) <= 30) {
        const content = uMatch[2].replace(/\|/g, " ").replace(/\s+/g, " ").trim();
        const topics = content
          .split(/\s*[-–—;,]\s*/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 3 && t.length <= 160);
        currentMod.units.push({
          unitNo: uMatch[1],
          content,
          hours: uMatch[3] ? Number(uMatch[3]) : null,
          topics: topics.length ? topics : [content]
        });
      } else if (/^\d{1,2}$/.test(cleanedLine) && currentMod.units.length > 0) {
        // Standalone unit number line before/after wrapped content — ignore
      } else if (!/^(Course\s*Outcome|Assessment|Internal|External|Total\b|Marks\b|Hrs\b)/i.test(cleanedLine)) {
        const cleanText = cleanedLine.replace(/\|/g, " ").replace(/\s+/g, " ").trim();
        if (currentMod.units.length > 0 && currentMod.units[currentMod.units.length - 1].content.length < 480) {
          const last = currentMod.units[currentMod.units.length - 1];
          last.content = `${last.content} ${cleanText}`.trim();
          const more = cleanText.split(/\s*[-–—;,]\s*/).map((t) => t.trim()).filter((t) => t.length >= 3 && t.length <= 160);
          last.topics = [...new Set([...last.topics, ...more])].slice(0, 14);
        } else if (currentMod.units.length === 0 && cleanText.length >= 4) {
          currentMod.units.push({
            unitNo: "1",
            content: cleanText,
            hours: null,
            topics: cleanText.split(/\s*[-–—;,]\s*/).map((t) => t.trim()).filter((t) => t.length >= 3 && t.length <= 160)
          });
        }
      }
    }
  }

  flushMod();
  return modules;
}

function parseReferencesFromLines(lines) {
  const refs = [];
  let collecting = false;
  for (const rawLine of lines) {
    const line = cleanPageFooter(cleanFauxBold(rawLine));
    if (!line) continue;
    if (/^(Reference|Suggested Reading|Books for Reference|Textbooks|Recommended Books|Core Readings|Reading List)/i.test(line)) {
      collecting = true;
      continue;
    }
    if (!collecting) continue;
    if (/^(Note:|Assessment|Mapping of COs|Course Code|MODEL QUESTION)/i.test(line)) break;
    if (/^\d{1,2}[.)]\s+/.test(line)) {
      refs.push(line.replace(/^\d{1,2}[.)]\s+/, "").trim());
    } else if (refs.length > 0) {
      refs[refs.length - 1] = `${refs[refs.length - 1]} ${line}`.trim();
    } else if (line.length > 15) {
      refs.push(line);
    }
  }
  return refs.slice(0, 25);
}

function parseCourseOutcomes(lines) {
  const cos = [];
  let collecting = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = cleanPageFooter(cleanFauxBold(lines[i]));
    if (!line) continue;
    if (/^Course\s+Outcome/i.test(line)) {
      collecting = true;
      continue;
    }
    if (collecting && /^(Detailed\s+Syllabus|Module\s*\|?\s*Unit|Mod\s+Unit|CONTENT$|\*\s*-\s*Remember)/i.test(line)) {
      break;
    }
    if (!collecting) continue;

    // Pattern A: "CO1 | statement | U | C | tools"
    const m = line.match(/^(CO\s*\d+|C0\s*\d+)\s*\|?\s*(.+)$/i);
    if (m) {
      const code = m[1].replace(/\s+/g, "").toUpperCase().replace("C0", "CO");
      const parts = m[2].split("|").map((x) => x.trim()).filter(Boolean);
      cos.push({
        coCode: code,
        statement: parts[0] || m[2].trim(),
        cognitiveLevel: parts[1] || null,
        knowledgeCategory: parts[2] || null,
        evaluationTools: parts.slice(3).join(" | ") || null
      });
      continue;
    }
    // Pattern B: "CO | statement" followed by "1 | rest..."
    const mSplit = line.match(/^CO\s*\|\s*(.+)$/i);
    const nextLine = i + 1 < lines.length ? cleanPageFooter(cleanFauxBold(lines[i + 1])) : "";
    const mNextNum = nextLine.match(/^(\d)\s*\|\s*(.+)$/);
    if (mSplit && mNextNum) {
      const combined = `${mSplit[1]} ${mNextNum[2]}`.replace(/\s+/g, " ");
      const parts = combined.split("|").map((x) => x.trim()).filter(Boolean);
      cos.push({
        coCode: `CO${mNextNum[1]}`,
        statement: parts[0] || combined,
        cognitiveLevel: parts[1] || null,
        knowledgeCategory: parts[2] || null,
        evaluationTools: parts.slice(3).join(" | ") || null
      });
      i += 1;
      continue;
    }
    if (cos.length > 0 && !/^(CO\s+Expected|CO\s+CO\s+Statement|Level|Category|Evaluation|Cognitive|#\s*-\s*Factual)/i.test(line)) {
      cos[cos.length - 1].statement = `${cos[cos.length - 1].statement} ${line.replace(/\|/g, " ").trim()}`.trim();
    }
  }
  return cos;
}

function extractOnlineCourses(pages, startPage, endPage) {
  const items = [];
  for (const p of pages) {
    if (p.page < startPage || p.page > endPage) continue;
    for (const raw of p.text.split("\n")) {
      const line = cleanPageFooter(cleanFauxBold(raw));
      if (!line || /LIST OF ONLINE COURSES|Sl\s*\|\s*Course Title/i.test(line)) continue;
      const m = line.match(/^(\d{1,3})\s+(.+?)\s{2,}(.+)$/) || line.match(/^(\d{1,3})\s*\|?\s*(.+)$/);
      if (m) {
        items.push({
          slNo: Number(m[1]),
          rawText: cleanFauxBold(line),
          pdfPage: p.page
        });
      }
    }
  }
  return items;
}

function extractModelQuestionPapers(pages, startPage, endPage) {
  const papers = [];
  let current = null;
  for (const p of pages) {
    if (p.page < startPage || p.page > endPage) continue;
    const text = cleanFauxBold(p.text);
    const lines = text.split("\n").map(cleanPageFooter).filter(Boolean);
    for (const line of lines) {
      if (/(?:^\*+\s*)?MODEL\s+QUESTION\s+PAPER\b/i.test(line)) {
        if (current) {
          current.pdfPageEnd = p.page;
          papers.push(current);
        }
        const after = line.replace(/^.*MODEL\s+QUESTION\s+PAPER\s*/i, "").trim();
        current = {
          id: `mqp-${papers.length + 1}`,
          courseCode: null,
          title: "",
          semester: null,
          headerLines: after ? [after] : [],
          sections: [],
          rawText: after || "",
          pdfPageStart: p.page,
          pdfPageEnd: p.page
        };
        continue;
      }
      if (!current) continue;
      if (current.headerLines.length < 7) {
        current.headerLines.push(line);
        const codeMatch = line.match(/([A-Z]{2,4}\d[A-Z]{2}\d{3}(?:\(\d+\))?)\s*[:–-]?\s*(.*)/i);
        if (codeMatch && !current.courseCode) {
          current.courseCode = normalizeCode(codeMatch[1]);
          current.title = codeMatch[2].replace(/\(Credits?:.*$/i, "").trim();
        }
        const semMatch = line.match(/\b(I|II|III|IV|V|VI|VII|VIII)\s+Semester/i);
        if (semMatch && !current.semester) {
          current.semester = parseRomanSem(semMatch[1]);
        }
      }
      current.rawText += (current.rawText ? "\n" : "") + line;
      current.pdfPageEnd = p.page;
    }
  }
  if (current) papers.push(current);

  return papers.map((paper, idx) => {
    const sections = [];
    let curSec = null;
    for (const line of paper.rawText.split("\n")) {
      const sMatch = line.match(/^(Section\s+[A-D]|PART\s+[A-D])\b(.*)$/i);
      if (sMatch) {
        curSec = { heading: sMatch[1].trim(), instruction: sMatch[2].trim(), questions: [] };
        sections.push(curSec);
        continue;
      }
      if (curSec) {
        const qMatch = line.match(/^(\d{1,2})\.\s+(.+)$/);
        if (qMatch) {
          curSec.questions.push({ no: Number(qMatch[1]), text: qMatch[2].trim() });
        } else if (curSec.questions.length > 0 && !/^\*+$/.test(line) && curSec.questions[curSec.questions.length - 1].text.length < 600) {
          curSec.questions[curSec.questions.length - 1].text += ` ${line}`;
        }
      }
    }
    return {
      id: `${paper.courseCode || `PAPER-${idx + 1}`}-p${paper.pdfPageStart}`,
      courseCode: paper.courseCode,
      title: paper.title || paper.headerLines[1] || "Model Question Paper",
      semester: paper.semester,
      pdfPageStart: paper.pdfPageStart,
      pdfPageEnd: paper.pdfPageEnd,
      sections,
      totalQuestions: sections.reduce((s, sec) => s + sec.questions.length, 0),
      rawText: paper.rawText.slice(0, 9000)
    };
  });
}

function extractAppendices(pages, startPage, endPage) {
  const sections = [];
  let cur = null;
  for (const p of pages) {
    if (p.page < startPage || p.page > endPage) continue;
    for (const raw of p.text.split("\n")) {
      const line = cleanPageFooter(cleanFauxBold(raw));
      if (!line) continue;
      if (/^([1-7]\.\s*Format\s+of|Appendix\b)/i.test(line)) {
        if (cur) sections.push(cur);
        cur = { title: line, pdfPageStart: p.page, pdfPageEnd: p.page, lines: [] };
      } else if (cur) {
        cur.pdfPageEnd = p.page;
        cur.lines.push(line);
      } else {
        cur = { title: "Appendix", pdfPageStart: p.page, pdfPageEnd: p.page, lines: [line] };
      }
    }
  }
  if (cur) sections.push(cur);
  return sections.map((s) => ({
    title: s.title,
    pdfPageStart: s.pdfPageStart,
    pdfPageEnd: s.pdfPageEnd,
    content: s.lines.join("\n").slice(0, 4000)
  }));
}

function extractCoursesForVersion(cfg) {
  const verDir = path.join(SYLLABUS_ROOT, cfg.version);
  const structure = readJson(path.join(verDir, "structure.json"));
  const guidelines = readJson(path.join(verDir, "guidelines.json"));
  const catalogMap = buildCatalogMap(structure);
  const pages = loadPages(cfg.version);

  // Build stream of lines tagged with pdfPage for the syllabus body
  const stream = [];
  for (const p of pages) {
    if (p.page < cfg.bodyStartPage || p.page > cfg.bodyEndPage) continue;
    for (const raw of p.text.split("\n")) {
      const line = cleanPageFooter(cleanFauxBold(raw));
      if (line) stream.push({ page: p.page, line });
    }
  }

  // Detect taught course starts cleanly (including swapped E-filing header)
  const starts = [];
  for (let i = 0; i < stream.length; i += 1) {
    const { page, line } = stream[i];
    const mCode = line.match(/^Course\s*Code\s*\|?\s*([A-Z]{2,4}\s*\d?\s*[A-Z]{2}\s*\d{3}(?:\s*\(\d+\))?)/i);
    if (mCode) {
      const printed = mCode[1].replace(/\s+/g, "").toUpperCase();
      const norm = normalizeCode(printed);
      // Skip exact duplicate header printed within 14 lines (e.g. COM4CJ203 p.66)
      const prev = starts[starts.length - 1];
      if (prev && prev.norm === norm && i - prev.lineIdx <= 18) {
        prev.duplicateHeaderSkipped = true;
        continue;
      }
      starts.push({ lineIdx: i, page, printed, norm, swapped: false });
      continue;
    }
    // Special case: swapped header "Course Code E-FILING OF TAX RETURNS" / "Course Title COM6FS113 (2)"
    if (/^Course\s*Code\s+E-?FILING\s+OF\s+TAX\s+RETURNS/i.test(line)) {
      const nextLine = stream[i + 1]?.line || "";
      const nextCode = nextLine.match(/COM6FS113\s*\(\d+\)/i);
      if (nextCode) {
        starts.push({
          lineIdx: i,
          page,
          printed: "COM6FS113(2)",
          norm: "COM6FS113(2)",
          swapped: true,
          forcedTitle: "E-FILING OF TAX RETURNS"
        });
      }
    }
  }

  const records = [];
  const seenCodes = new Map();
  const byCategory = {};

  for (let idx = 0; idx < starts.length; idx += 1) {
    const start = starts[idx];
    const endIdx = idx + 1 < starts.length ? starts[idx + 1].lineIdx : stream.length;
    const chunk = stream.slice(start.lineIdx, endIdx);
    const lines = chunk.map((x) => x.line);
    const pdfPageStart = start.page;
    const pdfPageEnd = chunk[chunk.length - 1]?.page || pdfPageStart;

    const catEntry = catalogMap.get(start.norm) || catalogMap.get(baseCode(start.norm)) || null;
    const flags = [];
    if (start.printed !== start.norm) {
      flags.push(`OFFICIAL_PDF_CODE_TYPO: Printed '${start.printed}', normalized to '${start.norm}'.`);
    }
    if (start.duplicateHeaderSkipped) {
      flags.push("DUPLICATE_HEADER_IN_PDF: Identical Course Code header block printed twice consecutively in official PDF; merged cleanly.");
    }
    if (start.swapped) {
      flags.push("SWAPPED_HEADER_IN_PDF: Official PDF swapped 'Course Code' and 'Course Title' labels for COM6FS113(2).");
    }

    // Parse header metadata
    let officialTitle = start.forcedTitle || "";
    let printedType = "";
    let semester = catEntry?.semester ?? null;
    let credits = catEntry?.credits ?? null;
    let totalHours = catEntry?.totalHours ?? null;
    let hoursPerWeek = catEntry?.hoursPerWeek ?? null;
    let academicLevel = null;
    let prerequisites = null;
    let courseSummary = "";

    const headerSlice = lines.slice(0, 28);
    for (let j = 0; j < headerSlice.length; j += 1) {
      const l = headerSlice[j];
      if (!officialTitle && /^Course\s*Title\s*\|?\s*(.+)/i.test(l) && !/COM\d/i.test(l)) {
        officialTitle = l.replace(/^Course\s*Title\s*\|?\s*/i, "").trim();
      } else if (!officialTitle && j === 1 && !/^Type\s+of\s+Course/i.test(l) && !/^Course\s*Title/i.test(l)) {
        officialTitle = l.trim();
      }
      if (/^Type\s+of\s+Course\s*\|?\s*(.+)/i.test(l)) {
        printedType = l.replace(/^Type\s+of\s+Course\s*\|?\s*/i, "").trim();
      }
      if (/^Semester\s*\|?\s*(.+)/i.test(l)) {
        const sVal = l.replace(/^Semester\s*\|?\s*/i, "").trim();
        semester = parseRomanSem(sVal) || semester;
      }
      if (/^Academic\s+Level\s*\|?\s*(.+)/i.test(l)) {
        academicLevel = l.replace(/^Academic\s+Level\s*\|?\s*/i, "").trim();
      }
      if (/^Pre-?requisites?\s*\|?\s*(.+)/i.test(l)) {
        prerequisites = l.replace(/^Pre-?requisites?\s*\|?\s*/i, "").trim();
      }
      // Numbers row: "4 3 - 2 75" or "3 3 - - 45"
      const numRow = l.match(/^([2-6])\s+(\d|-)\s+(\d|-)\s+(\d|-)\s+(\d{2,3})$/);
      if (numRow) {
        credits = Number(numRow[1]);
        totalHours = Number(numRow[5]);
        const lHrs = numRow[2] === "-" ? 0 : Number(numRow[2]);
        const tHrs = numRow[3] === "-" ? 0 : Number(numRow[3]);
        const pHrs = numRow[4] === "-" ? 0 : Number(numRow[4]);
        hoursPerWeek = lHrs + tHrs + pHrs || hoursPerWeek;
      }
    }

    // Course Summary (collect up to Course Outcome)
    let inSummary = false;
    for (const l of lines.slice(0, 60)) {
      if (/^Course\s*\|?\s*This\s+course/i.test(l) || /^Course\s+Summary/i.test(l)) {
        inSummary = true;
        courseSummary += (courseSummary ? " " : "") + l.replace(/^Course\s*(?:Summary)?\s*\|?\s*/i, "").trim();
        continue;
      }
      if (inSummary && /^(Course\s+Outcome|Detailed\s+Syllabus|Module\b)/i.test(l)) {
        break;
      }
      if (inSummary) {
        courseSummary += " " + l.replace(/^Summary\s*\|?\s*/i, "").trim();
      }
    }
    courseSummary = courseSummary.replace(/\s+/g, " ").trim();

    if (!officialTitle && catEntry?.title) officialTitle = catEntry.title;
    const finalTitle = cleanFauxBold(officialTitle || catEntry?.title || start.norm);

    const courseOutcomes = parseCourseOutcomes(lines);
    const modules = parseModulesFromLines(lines);
    const references = parseReferencesFromLines(lines);

    const courseCategory = catEntry?.category || printedType.toUpperCase() || "MAJOR";
    const catKey = categoryKey(courseCategory);

    // Build safe filename ID
    const safeCode = start.norm.replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
    let recordId = `uoc-${cfg.version}__${safeCode}`;
    if (seenCodes.has(start.norm)) {
      const n = seenCodes.get(start.norm) + 1;
      seenCodes.set(start.norm, n);
      recordId = `${recordId}-dup${n}`;
      flags.push(`DUPLICATE_CODE_OCCURRENCE_${n}`);
    } else {
      seenCodes.set(start.norm, 1);
    }

    const totalUnits = modules.reduce((s, m) => s + (m.units?.length || 0), 0);
    const status =
      modules.length >= 3 && courseOutcomes.length >= 2 && references.length >= 1
        ? "complete"
        : modules.length >= 1 || courseOutcomes.length >= 1
        ? "partial"
        : "incomplete";

    if (modules.length === 0) flags.push("NO_MODULES_PARSED");
    if (courseOutcomes.length === 0) flags.push("NO_CO_PARSED");

    const codeSemMatch = start.norm.match(/^COM([1-8])/);
    const inferredSem = codeSemMatch ? Number(codeSemMatch[1]) : null;
    const finalSemester = semester || catEntry?.semester || inferredSem || null;

    const record = {
      id: recordId,
      syllabusVersionCode: cfg.code,
      versionLabel: cfg.version,
      recordType: "taught_course",
      officialCourseCode: start.norm,
      normalizedCourseCode: baseCode(start.norm),
      printedCourseCode: start.printed,
      officialCourseTitle: finalTitle,
      catalogTitle: catEntry?.title || null,
      courseCategory: catKey.toUpperCase(),
      courseCategoryLabel: printedType || catEntry?.category || catKey,
      specializationOrGroup: catEntry?.specializationOrGroup || null,
      semester: finalSemester,
      academicLevel,
      credits: credits ?? catEntry?.credits ?? null,
      hoursPerWeek: hoursPerWeek ?? catEntry?.hoursPerWeek ?? null,
      totalHours: totalHours ?? catEntry?.totalHours ?? null,
      prerequisites,
      courseSummary: courseSummary || null,
      courseOutcomes,
      modules,
      references,
      rawTextExcerpt: lines.join("\n").slice(0, 6000),
      sourcePdf: cfg.pdfName,
      pdfPageStart,
      pdfPageEnd,
      status,
      needsManualReview: flags.length > 0,
      reviewFlags: flags
    };

    records.push(record);
    byCategory[catKey] = byCategory[catKey] || [];
    byCategory[catKey].push(record);
  }

  // Add the 3 official guideline components (Internship, Optional Project, Research Project)
  const guidelineItems = [
    {
      code: "COM6CJ349",
      title: "Internship in Commerce",
      semester: 6,
      credits: 2,
      totalHours: 60,
      data: guidelines.internship
    },
    {
      code: "COM8CJ449",
      title: "Project (Optional — B.Com Honours)",
      semester: 8,
      credits: 12,
      totalHours: 360,
      data: guidelines.optionalProject
    },
    {
      code: "COM8CJ499",
      title: "Research Project (B.Com Honours with Research)",
      semester: 8,
      credits: 12,
      totalHours: 360,
      data: guidelines.researchProject
    }
  ];

  byCategory.internship_project = [];
  for (const g of guidelineItems) {
    const gPages = cfg.guidelinePages[g.code] || [];
    const gRec = {
      id: `uoc-${cfg.version}__${g.code}`,
      syllabusVersionCode: cfg.code,
      versionLabel: cfg.version,
      recordType: "guideline_component",
      officialCourseCode: g.code,
      normalizedCourseCode: g.code,
      printedCourseCode: g.code,
      officialCourseTitle: g.title,
      catalogTitle: g.title,
      courseCategory: "INTERNSHIP_PROJECT",
      courseCategoryLabel: "Internship / Project",
      specializationOrGroup: null,
      semester: g.semester,
      academicLevel: g.semester >= 7 ? "400-499" : "300-399",
      credits: g.credits,
      hoursPerWeek: null,
      totalHours: g.totalHours,
      prerequisites: null,
      courseSummary: g.data?.overview || g.data?.description || "Official University of Calicut guideline-based component.",
      courseOutcomes: [],
      modules: [],
      evaluationRubric: g.data?.evaluation || [],
      references: [],
      sourcePdf: cfg.pdfName,
      pdfPageStart: gPages[0] || null,
      pdfPageEnd: gPages[gPages.length - 1] || null,
      status: "complete",
      needsManualReview: false,
      reviewFlags: []
    };
    records.push(gRec);
    byCategory.internship_project.push(gRec);
  }

  // Write version-isolated files
  const coursesDir = path.join(verDir, "courses");
  const recordsDir = path.join(coursesDir, "records");
  const catDir = path.join(coursesDir, "by_category");
  fs.mkdirSync(recordsDir, { recursive: true });
  fs.mkdirSync(catDir, { recursive: true });

  // Clean stale records ONLY in 2026-27 (and preserve/overwrite 2024-25 cleanly)
  if (cfg.version === "2026-27") {
    for (const f of fs.readdirSync(recordsDir)) {
      if (f.endsWith(".json")) fs.unlinkSync(path.join(recordsDir, f));
    }
  }

  const indexRows = [];
  for (const r of records) {
    const fileName = `${r.id}.json`;
    writeJson(path.join(recordsDir, fileName), r);
    indexRows.push({
      id: r.id,
      recordType: r.recordType,
      officialCourseCode: r.officialCourseCode,
      normalizedCourseCode: r.normalizedCourseCode,
      officialCourseTitle: r.officialCourseTitle,
      courseCategory: r.courseCategory,
      specializationOrGroup: r.specializationOrGroup,
      semester: r.semester,
      credits: r.credits,
      hoursPerWeek: r.hoursPerWeek,
      totalHours: r.totalHours,
      coCount: r.courseOutcomes.length,
      moduleCount: r.modules.length,
      unitCount: r.modules.reduce((s, m) => s + (m.units?.length || 0), 0),
      referenceCount: r.references.length,
      sourcePdf: r.sourcePdf,
      pdfPageStart: r.pdfPageStart,
      pdfPageEnd: r.pdfPageEnd,
      status: r.status,
      needsManualReview: r.needsManualReview,
      recordFile: `records/${fileName}`
    });
  }

  for (const [ck, list] of Object.entries(byCategory)) {
    writeJson(path.join(catDir, `${ck}.json`), list);
  }

  const countsByCategory = Object.fromEntries(
    Object.entries(byCategory).map(([k, arr]) => [k, arr.length])
  );
  const countsBySemester = {};
  for (const r of records) {
    const s = String(r.semester || "unspecified");
    countsBySemester[s] = (countsBySemester[s] || 0) + 1;
  }

  const extractedNormSet = new Set(records.map((r) => baseCode(r.officialCourseCode)));
  const missingFromCatalog = [];
  for (const [code, meta] of catalogMap.entries()) {
    if (code.includes("(")) continue;
    if (!extractedNormSet.has(baseCode(code))) {
      missingFromCatalog.push({ code: meta.courseCode, category: meta.category, title: meta.title });
    }
  }
  const uniqueMissing = [...new Map(missingFromCatalog.map((m) => [baseCode(m.code), m])).values()];

  const duplicates = [...seenCodes.entries()]
    .filter(([, cnt]) => cnt > 1)
    .map(([code, count]) => ({ code, count }));

  const indexData = {
    syllabusVersionCode: cfg.code,
    versionLabel: cfg.version,
    sourcePdf: cfg.pdfName,
    extractedAt: new Date().toISOString().slice(0, 10),
    totalRecords: records.length,
    taughtCourseRecords: records.filter((r) => r.recordType === "taught_course").length,
    guidelineCourseRecords: records.filter((r) => r.recordType === "guideline_component").length,
    countsByCategory,
    countsBySemester,
    courses: indexRows
  };
  writeJson(path.join(coursesDir, "_index.json"), indexData);

  // Programme Meta, Online Courses, Model Question Papers, Appendices
  const programmeMeta = extractProgrammeMeta(pages, cfg.version);
  writeJson(path.join(verDir, "programme_meta.json"), programmeMeta);

  const onlineCourses = extractOnlineCourses(pages, cfg.onlineStartPage, cfg.onlineStartPage);
  writeJson(path.join(verDir, "online_courses.json"), {
    syllabusVersionCode: cfg.code,
    sourcePdf: cfg.pdfName,
    pdfPage: cfg.onlineStartPage,
    count: onlineCourses.length,
    courses: onlineCourses
  });

  const modelQps = extractModelQuestionPapers(pages, cfg.modelQpStartPage, cfg.modelQpEndPage);
  writeJson(path.join(verDir, "model_question_papers.json"), {
    syllabusVersionCode: cfg.code,
    sourcePdf: cfg.pdfName,
    pdfPageRange: [cfg.modelQpStartPage, cfg.modelQpEndPage],
    count: modelQps.length,
    papers: modelQps
  });

  const appendices = extractAppendices(pages, cfg.appendixStartPage, cfg.appendixEndPage);
  writeJson(path.join(verDir, "appendices.json"), {
    syllabusVersionCode: cfg.code,
    sourcePdf: cfg.pdfName,
    pdfPageRange: [cfg.appendixStartPage, cfg.appendixEndPage],
    count: appendices.length,
    sections: appendices
  });

  const report = {
    syllabusVersionCode: cfg.code,
    versionLabel: cfg.version,
    stage: "2C-COMPLETE",
    generatedAt: new Date().toISOString().slice(0, 10),
    sourcePdf: cfg.pdfName,
    totalPdfPages: pages.length,
    summary: {
      totalRecordsExtracted: records.length,
      taughtCourses: indexData.taughtCourseRecords,
      guidelineComponents: indexData.guidelineCourseRecords,
      complete: records.filter((r) => r.status === "complete").length,
      partial: records.filter((r) => r.status === "partial").length,
      incomplete: records.filter((r) => r.status === "incomplete").length,
      missingFromCatalogCount: uniqueMissing.length,
      duplicateCourseCodesCount: duplicates.length,
      countsByCategory,
      countsBySemester,
      poCount: programmeMeta.programmeOutcomes.length,
      psoCount: programmeMeta.programmeSpecificOutcomes.length,
      onlineCoursesCount: onlineCourses.length,
      modelQuestionPapersCount: modelQps.length,
      appendicesCount: appendices.length
    },
    missingFromCatalog: uniqueMissing,
    duplicateCourseCodes: duplicates,
    flaggedForReview: records.filter((r) => r.needsManualReview).map((r) => ({
      code: r.officialCourseCode,
      pages: `${r.pdfPageStart}-${r.pdfPageEnd}`,
      flags: r.reviewFlags
    }))
  };
  writeJson(path.join(coursesDir, "extraction_report.json"), report);

  const md = [
    `# Syllabus Extraction Verification Report — ${cfg.version}`,
    `- **Version Code:** \`${cfg.code}\``,
    `- **Source PDF:** \`${cfg.pdfName}\` (${pages.length} pages)`,
    `- **Total Extracted Records:** **${records.length}** (${indexData.taughtCourseRecords} taught + ${indexData.guidelineCourseRecords} guidelines)`,
    `- **Complete / Partial / Incomplete:** ${report.summary.complete} / ${report.summary.partial} / ${report.summary.incomplete}`,
    `- **PO / PSO Extracted:** ${report.summary.poCount} / ${report.summary.psoCount}`,
    `- **Model Question Papers Extracted:** ${report.summary.modelQuestionPapersCount}`,
    `- **Online Courses / Appendices:** ${report.summary.onlineCoursesCount} / ${report.summary.appendicesCount}`,
    `- **Missing vs Structure Catalog:** ${uniqueMissing.length}`,
    `- **Duplicate Codes:** ${duplicates.length}`,
    "",
    "## Counts by Category",
    ...Object.entries(countsByCategory).map(([k, v]) => `- \`${k}\`: ${v}`),
    "",
    "## Counts by Semester",
    ...Object.entries(countsBySemester).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, v]) => `- Semester ${k}: ${v}`)
  ].join("\n");
  fs.writeFileSync(path.join(coursesDir, "extraction_report.md"), md, "utf8");

  return { cfg, records, report };
}

function updateVerificationFlags2026() {
  const path26 = path.join(SYLLABUS_ROOT, "2026-27", "verification_report.json");
  const vr = readJson(path26);
  const ensureIssue = (field, issue) => {
    if (!vr.issues.some((i) => i.field === field)) {
      vr.issues.push(issue);
    }
  };
  ensureIssue("Commencement year wording inconsistency", {
    severity: "warning",
    location: "PDF Page 1 (Order U.O.No. 6775/2026/Admn) vs PDF Page 3 (Cover)",
    field: "Commencement year wording inconsistency",
    finding:
      "Official Order states implementation 'with effect from 2026 Admission onwards' (and references U.O.No. 13138/2025/Admn dated 18.09.2025), whereas Cover prints '2026-27 ADMISSION ONWARDS'. Flagged for authorized administrator verification before changing admission-year mapping."
  });
  ensureIssue("Minor Group F naming variation", {
    severity: "info",
    location: "PDF Page 1 (Order) vs PDF Page 24 (Minor Grouping Table)",
    field: "Minor Group F naming variation",
    finding:
      "Order p.1 refers to 'Business and Finance Studies' while Grouping Table p.24 prints 'Business and Financial Studies (F)'. Preserved verbatim for admin review."
  });
  writeJson(path26, vr);
}

// Run extraction for BOTH versions separately
const results = VERSION_CONFIGS.map(extractCoursesForVersion);
updateVerificationFlags2026();

// Build cross-version diff report
const rec24 = new Map(results[0].records.map((r) => [baseCode(r.officialCourseCode), r]));
const rec26 = new Map(results[1].records.map((r) => [baseCode(r.officialCourseCode), r]));

const addedIn2026 = [];
const removedIn2026 = [];
const modifiedBetweenVersions = [];

for (const [code, r26] of rec26.entries()) {
  if (!rec24.has(code)) {
    addedIn2026.push({ code: r26.officialCourseCode, title: r26.officialCourseTitle, category: r26.courseCategory, semester: r26.semester });
  } else {
    const r24 = rec24.get(code);
    const titleChanged = r24.officialCourseTitle.toUpperCase() !== r26.officialCourseTitle.toUpperCase();
    const modCountChanged = r24.modules.length !== r26.modules.length;
    const summaryChanged = (r24.courseSummary || "").slice(0, 120) !== (r26.courseSummary || "").slice(0, 120);
    if (titleChanged || modCountChanged || summaryChanged) {
      modifiedBetweenVersions.push({
        code,
        title2024: r24.officialCourseTitle,
        title2026: r26.officialCourseTitle,
        modules2024: r24.modules.length,
        modules2026: r26.modules.length,
        titleChanged,
        modCountChanged,
        summaryChanged
      });
    }
  }
}
for (const [code, r24] of rec24.entries()) {
  if (!rec26.has(code)) {
    removedIn2026.push({ code: r24.officialCourseCode, title: r24.officialCourseTitle, category: r24.courseCategory, semester: r24.semester });
  }
}

const diffReport = {
  generatedAt: new Date().toISOString().slice(0, 10),
  versionsCompared: ["uoc-bcom-hons-2024-25", "uoc-bcom-hons-2026-27"],
  counts: {
    "2024-25": results[0].report.summary,
    "2026-27": results[1].report.summary
  },
  addedIn2026,
  removedIn2026,
  modifiedBetweenVersionsCount: modifiedBetweenVersions.length,
  modifiedBetweenVersions: modifiedBetweenVersions.slice(0, 80)
};
writeJson(path.join(SYLLABUS_ROOT, "version_diff_report.json"), diffReport);

console.log(
  JSON.stringify(
    {
      ok: true,
      "2024-25": results[0].report.summary,
      "2026-27": results[1].report.summary,
      addedIn2026Count: addedIn2026.length,
      removedIn2026Count: removedIn2026.length,
      modifiedBetweenVersionsCount: modifiedBetweenVersions.length
    },
    null,
    2
  )
);
