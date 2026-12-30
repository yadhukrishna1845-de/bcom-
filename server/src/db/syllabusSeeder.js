import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SYLLABUS_DIR = path.resolve(__dirname, "../../data/syllabus");
const VERSIONS = ["2024-25", "2026-27"];

function readJsonSafe(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

export function seedSyllabusDatabase(db, { hashPasswordFn } = {}) {
  const existingVersions = db.prepare("SELECT COUNT(*) AS cnt FROM syllabus_versions").get()?.cnt || 0;
  const existingCourses = db.prepare("SELECT COUNT(*) AS cnt FROM syllabus_courses").get()?.cnt || 0;
  const now = new Date().toISOString();

  if (existingVersions < VERSIONS.length || existingCourses === 0) {
    const insertVersion = db.prepare(`
      INSERT OR REPLACE INTO syllabus_versions (
        code, version_label, order_no, order_date, effective_from_year, is_primary, status,
        total_pdf_pages, manifest_json, verification_json, programme_meta_json, structure_json,
        evaluation_scheme_json, guidelines_json, online_courses_json, appendices_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertCourse = db.prepare(`
      INSERT OR REPLACE INTO syllabus_courses (
        id, version_code, course_code, normalized_code, title, category, specialization_or_group,
        semester, credits, hours_per_week, total_hours, record_type, pdf_name,
        pdf_page_start, pdf_page_end, status, needs_manual_review, data_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertModule = db.prepare(`
      INSERT OR REPLACE INTO syllabus_modules (
        id, course_id, version_code, course_code, module_no, title, hours, marks,
        is_open_ended, units_json, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMqp = db.prepare(`
      INSERT OR REPLACE INTO syllabus_model_papers (
        id, version_code, course_code, title, semester, pdf_page_start, pdf_page_end,
        total_questions, data_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec("BEGIN");
    try {
      for (const ver of VERSIONS) {
        const verDir = path.join(SYLLABUS_DIR, ver);
        const manifest = readJsonSafe(path.join(verDir, "manifest.json"));
        if (!manifest) continue;

        const verification = readJsonSafe(path.join(verDir, "verification_report.json"), { issues: [] });
        const programmeMeta = readJsonSafe(path.join(verDir, "programme_meta.json"), {});
        const structure = readJsonSafe(path.join(verDir, "structure.json"), {});
        const evalScheme = readJsonSafe(path.join(verDir, "evaluation_scheme.json"), {});
        const guidelines = readJsonSafe(path.join(verDir, "guidelines.json"), {});
        const onlineCourses = readJsonSafe(path.join(verDir, "online_courses.json"), { courses: [] });
        const appendices = readJsonSafe(path.join(verDir, "appendices.json"), { sections: [] });
        const modelPapers = readJsonSafe(path.join(verDir, "model_question_papers.json"), { papers: [] });

        insertVersion.run(
          manifest.syllabusVersionCode,
          manifest.versionLabel,
          manifest.universityOrder?.orderNo || "",
          manifest.universityOrder?.date || "",
          Number(manifest.effectiveFromAdmissionYear) || (ver === "2024-25" ? 2024 : 2026),
          manifest.isPrimary ? 1 : 0,
          "active",
          Number(manifest.sourceDocument?.totalPdfPages) || 0,
          JSON.stringify(manifest),
          JSON.stringify(verification),
          JSON.stringify(programmeMeta),
          JSON.stringify(structure),
          JSON.stringify(evalScheme),
          JSON.stringify(guidelines),
          JSON.stringify(onlineCourses),
          JSON.stringify(appendices),
          now
        );

        const recordsDir = path.join(verDir, "courses", "records");
        if (fs.existsSync(recordsDir)) {
          const files = fs.readdirSync(recordsDir).filter((f) => f.endsWith(".json")).sort();
          for (const f of files) {
            const rec = readJsonSafe(path.join(recordsDir, f));
            if (!rec) continue;
            insertCourse.run(
              rec.id,
              manifest.syllabusVersionCode,
              rec.officialCourseCode,
              rec.normalizedCourseCode || rec.officialCourseCode,
              rec.officialCourseTitle,
              rec.courseCategory,
              rec.specializationOrGroup || null,
              rec.semester ?? null,
              rec.credits ?? null,
              rec.hoursPerWeek ?? null,
              rec.totalHours ?? null,
              rec.recordType || "taught_course",
              rec.sourcePdf || manifest.sourceDocument?.path || "",
              rec.pdfPageStart ?? null,
              rec.pdfPageEnd ?? null,
              rec.status || "complete",
              rec.needsManualReview ? 1 : 0,
              JSON.stringify(rec)
            );

            const mods = Array.isArray(rec.modules) ? rec.modules : [];
            mods.forEach((m, idx) => {
              const modId = `${rec.id}__M${idx + 1}_${String(m.moduleNo || idx + 1).replace(/[^A-Z0-9]/gi, "")}`;
              insertModule.run(
                modId,
                rec.id,
                manifest.syllabusVersionCode,
                rec.officialCourseCode,
                String(m.moduleNo || idx + 1),
                m.title || `Module ${idx + 1}`,
                m.hours ?? null,
                m.marks ?? null,
                m.isOpenEnded ? 1 : 0,
                JSON.stringify(m.units || []),
                idx
              );
            });
          }
        }

        const papers = Array.isArray(modelPapers?.papers) ? modelPapers.papers : [];
        for (const p of papers) {
          insertMqp.run(
            `${manifest.syllabusVersionCode}__${p.id}`,
            manifest.syllabusVersionCode,
            p.courseCode || null,
            p.title || "Model Question Paper",
            p.semester ?? null,
            p.pdfPageStart ?? null,
            p.pdfPageEnd ?? null,
            Number(p.totalQuestions) || 0,
            JSON.stringify(p)
          );
        }
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  // Seed default admission-year mappings if empty
  const mappingCount = db.prepare("SELECT COUNT(*) AS cnt FROM admission_year_mappings").get()?.cnt || 0;
  if (mappingCount === 0) {
    const insMap = db.prepare(`
      INSERT OR IGNORE INTO admission_year_mappings
      (admission_year, syllabus_version_code, is_verified, flagged_note, updated_by, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insMap.run(
      "2024-25",
      "uoc-bcom-hons-2024-25",
      1,
      "Verified per U.O.No. 3843/2025/Admn (07.03.2025) — 2024-25 admission onwards.",
      "system",
      now
    );
    insMap.run(
      "2025-26",
      "uoc-bcom-hons-2024-25",
      1,
      "Mapped to 2024-25 baseline until separate U.O.No. 13138/2025/Admn PDF is provided for verification.",
      "system",
      now
    );
    insMap.run(
      "2026-27",
      "uoc-bcom-hons-2026-27",
      0,
      "FLAGGED FOR ADMIN VERIFICATION: Official Order U.O.No. 6775/2026/Admn (p.1) states '2026 Admission onwards' while Cover (p.3) prints '2026-27 ADMISSION ONWARDS'.",
      "system",
      now
    );
  }

  // Seed default faculty & admin demo accounts if missing
  if (typeof hashPasswordFn === "function") {
    const ensureUser = (email, password, name, role, track) => {
      const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
      if (exists) return;
      const res = db
        .prepare(
          "INSERT INTO users (email, password_hash, display_name, primary_track, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .run(email, hashPasswordFn(password), name, track, role, now, now);
      db.prepare(
        "INSERT OR IGNORE INTO user_preferences (user_id, theme, selected_date_range, selected_category, show_welcome_message, updated_at) VALUES (?, 'light', 'all', 'all', 1, ?)"
      ).run(Number(res.lastInsertRowid), now);
    };
    ensureUser("faculty@commercia.edu", "Faculty@123", "Demo Faculty", "faculty", "Commerce Faculty");
    ensureUser("admin@commercia.edu", "Admin@123", "Syllabus Admin", "admin", "Academic Administration");
    ensureUser("faculty", "fac123", "Demo Faculty", "faculty", "Commerce Faculty");
    ensureUser("admin", "admin123", "Demo Admin", "admin", "Academic Administration");
  }

  // Seed starter curriculum-linked assignments if empty
  const assignCount = db.prepare("SELECT COUNT(*) AS cnt FROM assignments").get()?.cnt || 0;
  if (assignCount === 0) {
    const insA = db.prepare(`
      INSERT INTO assignments (
        version_code, course_code, module_no, title, assignment_type, objective,
        instructions, submission_format, due_date, max_marks, rubric_json, approved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const starters = [
      [
        "uoc-bcom-hons-2026-27", "COM1CJ101", "I",
        "Fayol's 14 Principles in Modern Business",
        "case_study",
        "Apply classical management principles to a real-world Indian organization.",
        "Select one Indian enterprise (e.g., TCS, HDFC Bank, or Amul). Evaluate how any 5 of Fayol's 14 principles operate in its structure and culture. Write 400–600 words.",
        "Structured Text / Report", 20,
        ["Identification of principles (5)", "Real-world linkage (8)", "Critical evaluation (5)", "Clarity & conclusion (2)"]
      ],
      [
        "uoc-bcom-hons-2026-27", "COM2CJ101", "II",
        "Preparation of Final Accounts with Adjustments",
        "numerical",
        "Prepare Trading, P&L Account and Balance Sheet from a given Trial Balance.",
        "Solve the practice Trial Balance problem in the Practical Lab Centre (Financial Accounting Lab), paste your verified statement totals and note 2 accounting adjustments applied.",
        "Numerical Working + Note", 25,
        ["Journal/adjustment accuracy (8)", "Trading & P&L accuracy (9)", "Balance Sheet tally (8)"]
      ],
      [
        "uoc-bcom-hons-2026-27", "COM3CJ201", "I",
        "Contract Act Essential Elements Analysis",
        "short_written",
        "Distinguish valid contracts, void agreements, and voidable contracts with examples.",
        "Explain any 4 essential elements of a valid contract under the Indian Contract Act, 1872 with brief everyday commerce illustrations.",
        "Short Written Answer", 15,
        ["Legal accuracy (6)", "Examples (5)", "Presentation (4)"]
      ],
      [
        "uoc-bcom-hons-2024-25", "COM1CJ101", "I",
        "Evolution of Management Thought Review",
        "short_written",
        "Compare Scientific Management (F.W. Taylor) and Administrative Theory (Henri Fayol).",
        "Prepare a concise comparison table covering focus, level of application, key techniques, and relevance today (300–450 words).",
        "Comparison Table + Note", 20,
        ["Conceptual clarity (8)", "Comparison dimensions (8)", "Conclusion (4)"]
      ],
      [
        "uoc-bcom-hons-2024-25", "COM2CJ101", "I",
        "Double-Entry Journal & Trial Balance Lab Report",
        "practical_lab_report",
        "Document journal entries, ledger posting, and trial balance verification.",
        "Complete the Financial Accounting lab exercise and submit a brief report summarizing debit/credit rules applied and any rectification steps.",
        "Lab Report", 25,
        ["Accuracy of entries (10)", "Ledger & Trial Balance summary (10)", "Reflection (5)"]
      ]
    ];
    for (const [ver, code, mod, title, type, obj, inst, fmt, max, rubric] of starters) {
      insA.run(ver, code, mod, title, type, obj, inst, fmt, null, max, JSON.stringify(rubric), now);
    }
  }
}
