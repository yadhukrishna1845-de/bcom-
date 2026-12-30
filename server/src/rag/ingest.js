import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chunkDocument } from "./chunker.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KNOWLEDGE_DIR = path.resolve(__dirname, "../../data/knowledge");
const FRONTEND_DATA_DIR = path.resolve(__dirname, "../../../src/data");
const SYLLABUS_DIR = path.resolve(__dirname, "../../data/syllabus");

function readJsonSafe(fileName) {
  const filePath = path.join(FRONTEND_DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function buildPortalStructuredDocs() {
  const docs = [];

  const departments = readJsonSafe("departments.json") || [];
  for (const d of departments) {
    const lines = [
      `# ${d.name} (${d.shortName})`,
      d.overview || d.shortDescription || "",
      d.importance ? `Industry Importance: ${d.importance}` : "",
      d.demandOverview ? `Career Demand: ${d.demandOverview}` : "",
      d.technicalSkills?.length ? `Technical Skills: ${d.technicalSkills.join(", ")}` : "",
      d.softSkills?.length ? `Soft Skills: ${d.softSkills.join(", ")}` : "",
      d.careerOpportunities?.length ? `Roles & Career Paths: ${d.careerOpportunities.join(", ")}` : "",
      d.highlights?.length ? `Highlights: ${d.highlights.join("; ")}` : ""
    ].filter(Boolean);

    if (d.salaryBands?.length) {
      lines.push("", "## Indicative INR Salary Bands (Portal Guide)");
      lines.push("| Level | Indicative Annual CTC Range (INR) | Notes |");
      lines.push("| --- | --- | --- |");
      for (const sb of d.salaryBands.slice(0, 5)) {
        lines.push(`| ${sb.level || sb.stage || "Role"} | ${sb.range || sb.ctc || "See department page"} | ${sb.notes || sb.focus || "-"} |`);
      }
    }

    docs.push({
      sourceId: `SRC-DEPT-${d.id.toUpperCase()}`,
      title: `${d.name} Department Guide`,
      module: "career",
      topic: d.name,
      level: "UG-All",
      jurisdictionOrStandard: "India / Commercia Curriculum",
      effectiveYear: "2024-25",
      route: `/departments/${d.id}`,
      rawText: lines.join("\n")
    });
  }

  const labs = readJsonSafe("labs.json") || [];
  for (const l of labs) {
    const lines = [
      `# Practical Lab: ${l.title}`,
      l.shortDescription || l.summary || "",
      l.objectives?.length ? `Learning Objectives: ${l.objectives.join("; ")}` : "",
      l.hints?.length ? `Guided Hints Progression: ${l.hints.join(" | ")}` : "",
      `Difficulty Tiers: ${(l.difficultyTiers || ["easy", "medium", "hard"]).join(", ")}`,
      `Estimated Time: ${l.estimatedMinutes || 15} mins`,
      `Portal URL: /labs/${l.id}`
    ].filter(Boolean);

    docs.push({
      sourceId: `SRC-LAB-${l.id.toUpperCase()}`,
      title: `Practice Lab: ${l.title}`,
      module: "labs",
      topic: l.title,
      level: "Practical-Lab",
      jurisdictionOrStandard: l.sourceLabel || "Commercia Interactive Lab",
      effectiveYear: "2024-25",
      route: `/labs/${l.id}`,
      rawText: lines.join("\n")
    });
  }

  const roles = readJsonSafe("roles.json") || [];
  for (const r of roles) {
    const lines = [
      `# Career Role: ${r.title}`,
      `Department: ${r.departmentName || r.deptId} | Level: ${r.careerLevel || "Entry"} | Work Style: ${r.workStyle || "Hybrid"}`,
      `Indicative Entry Minimum Compensation: INR ${r.minSalaryINR || 0}`,
      r.shortDescription || r.detailedOverview || "",
      r.tools?.length ? `Core Tools: ${r.tools.join(", ")}` : "",
      r.technicalSkills?.length ? `Technical Skills: ${r.technicalSkills.join(", ")}` : ""
    ].filter(Boolean);

    docs.push({
      sourceId: `SRC-ROLE-${r.id.toUpperCase()}`,
      title: `Role Profile: ${r.title}`,
      module: "career",
      topic: r.title,
      level: r.careerLevel || "Entry",
      jurisdictionOrStandard: "India / Commercia Career Catalog",
      effectiveYear: "2024-25",
      route: `/roles/${r.id}`,
      rawText: lines.join("\n")
    });
  }

  const certs = readJsonSafe("certifications.json") || [];
  if (certs.length > 0) {
    const certRows = [
      "# B.Com Certifications & Professional Qualifications Directory",
      "| Credential | Issuing Body | Type | Level | Duration |",
      "| --- | --- | --- | --- | --- |"
    ];
    for (const c of certs) {
      certRows.push(
        `| ${c.name} | ${c.provider} | ${c.type} | ${c.difficulty} | ${c.duration || "-"} |`
      );
    }
    docs.push({
      sourceId: "SRC-CERTS-DIRECTORY",
      title: "Certifications & Professional Bodies Guide",
      module: "career",
      topic: "CA, CMA, ACCA, CFA, NISM & Certifications",
      level: "UG-All",
      jurisdictionOrStandard: "India & Global Commerce Credentials",
      effectiveYear: "2024-25",
      route: "/departments",
      rawText: certRows.join("\n")
    });
  }

  const companies = readJsonSafe("companies.json") || [];
  if (companies.length > 0) {
    const compRows = [
      "# 26-Company Indian Financial Dataset Index",
      "Contains illustrative multi-year financial disclosures separated into Banking Format vs Corporate Ind AS Schedule III Format.",
      "| Company | Short Name | Sector | Format | Status | Route |",
      "| --- | --- | --- | --- | --- | --- |"
    ];
    for (const c of companies) {
      compRows.push(
        `| ${c.name} | ${c.shortName} | ${c.sector} | ${c.statementFormat} | ${c.dataStatus} | /companies/${c.id} |`
      );
    }
    docs.push({
      sourceId: "SRC-COMPANIES-26",
      title: "26 Indian Companies Financial Library",
      module: "companies",
      topic: "Company Financial Statements & Sector Ratios",
      level: "UG-Sem4-6",
      jurisdictionOrStandard: "India / Ind AS & RBI Banking Disclosure Educational Dataset",
      effectiveYear: "2024-25",
      route: "/companies",
      rawText: compRows.join("\n")
    });
  }

  const payrollRules = readJsonSafe("payrollRules.json");
  if (payrollRules?.configurations?.length) {
    const rows = [
      "# Indian Payroll Statutory Configurations (Educational Reference)",
      payrollRules.metadata?.notes || "",
      "| Config | Effective Date | EPF Wage Ceiling | Employee EPF % | ESI Ceiling | ESI Employee/Employer % |",
      "| --- | --- | --- | --- | --- | --- |"
    ];
    for (const cfg of payrollRules.configurations) {
      rows.push(
        `| ${cfg.label} | ${cfg.effectiveDate} | INR ${cfg.epfWageCeiling} | ${cfg.epfEmployeePct}% | INR ${cfg.esiGrossCeiling} | ${cfg.esiEmployeePct}% / ${cfg.esiEmployerPct}% |`
      );
    }
    docs.push({
      sourceId: "SRC-PAYROLL-EPF-ESI",
      title: "Payroll EPF, ESI & State Professional Tax Rules",
      module: "payroll",
      topic: "Payroll Compliance, EPF Ceiling, ESI & State PT",
      level: "UG-Sem5-6",
      jurisdictionOrStandard: "India / EPFO & ESIC Educational Reference",
      effectiveYear: "2026-27",
      route: "/labs/corporate-resume-payroll",
      rawText: rows.join("\n")
    });
  }

  return docs;
}

function buildVersionedSyllabusDocs() {
  const docs = [];
  for (const ver of ["2024-25", "2026-27"]) {
    const recordsDir = path.join(SYLLABUS_DIR, ver, "courses", "records");
    if (!fs.existsSync(recordsDir)) continue;
    const files = fs.readdirSync(recordsDir).filter((f) => f.endsWith(".json")).sort();
    for (const file of files) {
      try {
        const rec = JSON.parse(fs.readFileSync(path.join(recordsDir, file), "utf-8"));
        const lines = [
          `# [${ver}] ${rec.officialCourseCode}: ${rec.officialCourseTitle}`,
          `Syllabus Version: ${rec.syllabusVersionCode} (${ver}) | Category: ${rec.courseCategory} | Semester: ${rec.semester || "-"} | Credits: ${rec.credits || "-"}`,
          `Official Source: ${rec.sourcePdf} (PDF pp. ${rec.pdfPageStart}–${rec.pdfPageEnd})`,
          rec.courseSummary ? `Course Summary: ${rec.courseSummary}` : ""
        ].filter(Boolean);

        if (rec.courseOutcomes?.length) {
          lines.push("Course Outcomes: " + rec.courseOutcomes.slice(0, 4).map((c) => `${c.coCode}: ${c.statement}`).join(" | "));
        }
        for (const m of (rec.modules || []).slice(0, 6)) {
          const uText = (m.units || []).slice(0, 5).map((u) => `U${u.unitNo}: ${u.content.slice(0, 140)}`).join("; ");
          lines.push(`Module ${m.moduleNo} (${m.hours || "-"}h): ${m.title}${uText ? ` — ${uText}` : ""}`);
        }
        if (rec.references?.length) {
          lines.push(`References: ${rec.references.slice(0, 3).join("; ")}`);
        }

        docs.push({
          sourceId: `SYL-${ver}-${rec.officialCourseCode}`,
          title: `[${ver}] ${rec.officialCourseCode} — ${rec.officialCourseTitle}`,
          module: `syllabus-${ver}`,
          topic: `${rec.officialCourseCode} ${rec.officialCourseTitle}`,
          level: `Sem-${rec.semester || "All"}`,
          jurisdictionOrStandard: `University of Calicut B.Com Honours (${ver}) — PDF pp. ${rec.pdfPageStart}-${rec.pdfPageEnd}`,
          effectiveYear: ver,
          route: `/theory?course=${encodeURIComponent(rec.officialCourseCode)}`,
          rawText: lines.join("\n")
        });
      } catch {
        // skip unreadable record
      }
    }
  }
  return docs;
}

export function buildAllKnowledgeChunks({ knowledgeDir = KNOWLEDGE_DIR } = {}) {
  const allDocs = [];

  if (fs.existsSync(knowledgeDir)) {
    const files = fs
      .readdirSync(knowledgeDir)
      .filter((f) => /\.(md|txt)$/i.test(f))
      .sort();
    for (const file of files) {
      const fullPath = path.join(knowledgeDir, file);
      const rawText = fs.readFileSync(fullPath, "utf-8");
      const baseId = `SRC-DOC-${path.basename(file, path.extname(file)).toUpperCase()}`;
      allDocs.push({
        sourceId: baseId,
        title: path.basename(file, path.extname(file)),
        module: "general",
        rawText
      });
    }
  }

  allDocs.push(...buildPortalStructuredDocs());
  allDocs.push(...buildVersionedSyllabusDocs());

  const chunks = [];
  for (const doc of allDocs) {
    chunks.push(...chunkDocument(doc));
  }
  return chunks;
}

export function ingestKnowledgeBase(db, { force = false, knowledgeDir = KNOWLEDGE_DIR } = {}) {
  const rowCount = db.prepare("SELECT COUNT(*) AS cnt FROM knowledge_chunks").get()?.cnt || 0;
  const chunks = buildAllKnowledgeChunks({ knowledgeDir });
  if (!force && rowCount === chunks.length && rowCount > 0) {
    return { indexedCount: rowCount, skipped: true };
  }

  const now = new Date().toISOString();
  db.exec("DELETE FROM knowledge_chunks");
  const stmt = db.prepare(
    `INSERT INTO knowledge_chunks
     (chunk_id, source_id, title, module, topic, level, jurisdiction_or_standard, effective_year, route, content, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const ch of chunks) {
    stmt.run(
      ch.chunkId,
      ch.sourceId,
      ch.title,
      ch.module,
      ch.topic,
      ch.level,
      ch.jurisdictionOrStandard,
      ch.effectiveYear,
      ch.route,
      ch.content,
      now
    );
  }

  return { indexedCount: chunks.length, skipped: false };
}
