import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIFF_REPORT_PATH = path.resolve(__dirname, "../../data/syllabus/version_diff_report.json");

function safeParse(str, fallback = null) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function createSyllabusService(db) {
  function resolveVersionCode(input) {
    if (!input) {
      const prim = db.prepare("SELECT code FROM syllabus_versions WHERE is_primary = 1 LIMIT 1").get();
      return prim?.code || "uoc-bcom-hons-2026-27";
    }
    const raw = String(input).trim();
    const byCode = db.prepare("SELECT code FROM syllabus_versions WHERE code = ? OR version_label = ?").get(raw, raw);
    if (byCode) return byCode.code;
    const byMap = db
      .prepare("SELECT syllabus_version_code FROM admission_year_mappings WHERE admission_year = ?")
      .get(raw);
    if (byMap) return byMap.syllabus_version_code;
    return null;
  }

  return {
    resolveVersionCode,

    listVersions() {
      const rows = db.prepare("SELECT * FROM syllabus_versions ORDER BY effective_from_year ASC").all();
      return rows.map((r) => {
        const courseCount = db
          .prepare("SELECT COUNT(*) AS cnt FROM syllabus_courses WHERE version_code = ?")
          .get(r.code)?.cnt || 0;
        const mqpCount = db
          .prepare("SELECT COUNT(*) AS cnt FROM syllabus_model_papers WHERE version_code = ?")
          .get(r.code)?.cnt || 0;
        const verification = safeParse(r.verification_json, { issues: [] });
        return {
          code: r.code,
          versionLabel: r.version_label,
          orderNo: r.order_no,
          orderDate: r.order_date,
          effectiveFromYear: r.effective_from_year,
          isPrimary: Boolean(r.is_primary),
          status: r.status,
          totalPdfPages: r.total_pdf_pages,
          courseCount,
          modelPaperCount: mqpCount,
          flaggedIssuesCount: (verification.issues || []).length,
          manifest: safeParse(r.manifest_json, {})
        };
      });
    },

    getVersionDetail(versionOrLabel) {
      const code = resolveVersionCode(versionOrLabel);
      if (!code) return null;
      const r = db.prepare("SELECT * FROM syllabus_versions WHERE code = ?").get(code);
      if (!r) return null;
      return {
        code: r.code,
        versionLabel: r.version_label,
        orderNo: r.order_no,
        orderDate: r.order_date,
        effectiveFromYear: r.effective_from_year,
        isPrimary: Boolean(r.is_primary),
        status: r.status,
        totalPdfPages: r.total_pdf_pages,
        manifest: safeParse(r.manifest_json, {}),
        verification: safeParse(r.verification_json, { issues: [] }),
        programmeMeta: safeParse(r.programme_meta_json, {}),
        structure: safeParse(r.structure_json, {}),
        evaluationScheme: safeParse(r.evaluation_scheme_json, {}),
        guidelines: safeParse(r.guidelines_json, {}),
        onlineCourses: safeParse(r.online_courses_json, { courses: [] }),
        appendices: safeParse(r.appendices_json, { sections: [] })
      };
    },

    listAdmissionMappings() {
      return db
        .prepare(
          `SELECT m.*, v.version_label, v.order_no, v.order_date
           FROM admission_year_mappings m
           JOIN syllabus_versions v ON v.code = m.syllabus_version_code
           ORDER BY m.admission_year ASC`
        )
        .all()
        .map((r) => ({
          admissionYear: r.admission_year,
          syllabusVersionCode: r.syllabus_version_code,
          versionLabel: r.version_label,
          orderNo: r.order_no,
          orderDate: r.order_date,
          isVerified: Boolean(r.is_verified),
          flaggedNote: r.flagged_note,
          updatedBy: r.updated_by,
          updatedAt: r.updated_at
        }));
    },

    updateAdmissionMapping({ admissionYear, syllabusVersionCode, isVerified, flaggedNote, actor }) {
      const verCode = resolveVersionCode(syllabusVersionCode);
      if (!verCode) {
        const err = new Error("Invalid syllabus version code.");
        err.status = 400;
        err.code = "INVALID_VERSION";
        err.isPublic = true;
        throw err;
      }
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO admission_year_mappings (admission_year, syllabus_version_code, is_verified, flagged_note, updated_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(admission_year) DO UPDATE SET
           syllabus_version_code = excluded.syllabus_version_code,
           is_verified = excluded.is_verified,
           flagged_note = excluded.flagged_note,
           updated_by = excluded.updated_by,
           updated_at = excluded.updated_at`
      ).run(
        String(admissionYear).trim(),
        verCode,
        isVerified ? 1 : 0,
        String(flaggedNote || "").trim(),
        actor?.email || "admin",
        now
      );

      db.prepare(
        `INSERT INTO syllabus_audit_logs (actor_user_id, actor_role, action, target_type, target_id, details_json, created_at)
         VALUES (?, ?, 'UPDATE_ADMISSION_MAPPING', 'admission_year_mapping', ?, ?, ?)`
      ).run(
        actor?.id || null,
        actor?.role || "admin",
        String(admissionYear).trim(),
        JSON.stringify({ syllabusVersionCode: verCode, isVerified: Boolean(isVerified), flaggedNote }),
        now
      );

      return this.listAdmissionMappings();
    },

    listSemesters(versionOrLabel) {
      const code = resolveVersionCode(versionOrLabel);
      if (!code) return null;
      const v = db.prepare("SELECT structure_json FROM syllabus_versions WHERE code = ?").get(code);
      const structure = safeParse(v?.structure_json, {});
      const courseCounts = db
        .prepare("SELECT semester, COUNT(*) AS cnt FROM syllabus_courses WHERE version_code = ? GROUP BY semester")
        .all(code);
      const cntMap = Object.fromEntries(courseCounts.map((c) => [c.semester, c.cnt]));
      return (structure.semesters || []).map((s) => ({
        ...s,
        extractedCourseCount: cntMap[s.semester] || 0
      }));
    },

    listCourses({ version, semester, category, q, minorGroup } = {}) {
      const code = resolveVersionCode(version);
      if (!code) return null;

      const clauses = ["version_code = ?"];
      const params = [code];

      if (semester && semester !== "all") {
        clauses.push("semester = ?");
        params.push(Number(semester));
      }
      if (category && category !== "all") {
        clauses.push("UPPER(category) = ?");
        params.push(String(category).toUpperCase());
      }
      if (minorGroup) {
        clauses.push("UPPER(COALESCE(specialization_or_group, '')) LIKE ?");
        params.push(`%${String(minorGroup).toUpperCase()}%`);
      }
      if (q && String(q).trim()) {
        const needle = `%${String(q).trim().toLowerCase()}%`;
        clauses.push("(LOWER(course_code) LIKE ? OR LOWER(title) LIKE ? OR LOWER(COALESCE(specialization_or_group, '')) LIKE ?)");
        params.push(needle, needle, needle);
      }

      const rows = db
        .prepare(
          `SELECT id, version_code, course_code, normalized_code, title, category, specialization_or_group,
                  semester, credits, hours_per_week, total_hours, record_type, pdf_name,
                  pdf_page_start, pdf_page_end, status, needs_manual_review
           FROM syllabus_courses
           WHERE ${clauses.join(" AND ")}
           ORDER BY COALESCE(semester, 99) ASC, category ASC, course_code ASC`
        )
        .all(...params);

      const modCounts = db
        .prepare("SELECT course_id, COUNT(*) AS cnt FROM syllabus_modules WHERE version_code = ? GROUP BY course_id")
        .all(code);
      const modMap = Object.fromEntries(modCounts.map((m) => [m.course_id, m.cnt]));

      return {
        versionCode: code,
        courses: rows.map((r) => ({
          id: r.id,
          versionCode: r.version_code,
          courseCode: r.course_code,
          normalizedCourseCode: r.normalized_code,
          title: r.title,
          category: r.category,
          specializationOrGroup: r.specialization_or_group,
          semester: r.semester,
          credits: r.credits,
          hoursPerWeek: r.hours_per_week,
          totalHours: r.total_hours,
          recordType: r.record_type,
          moduleCount: modMap[r.id] || 0,
          sourcePdf: r.pdf_name,
          pdfPageStart: r.pdf_page_start,
          pdfPageEnd: r.pdf_page_end,
          status: r.status,
          needsManualReview: Boolean(r.needs_manual_review)
        }))
      };
    },

    getCourseDetail(version, courseCodeOrId) {
      const code = resolveVersionCode(version);
      if (!code) return null;
      const needle = String(courseCodeOrId || "").trim().toUpperCase();
      const row = db
        .prepare(
          `SELECT * FROM syllabus_courses
           WHERE version_code = ? AND (UPPER(id) = ? OR UPPER(course_code) = ? OR UPPER(normalized_code) = ?)
           LIMIT 1`
        )
        .get(code, needle, needle, needle);
      if (!row) return null;
      const data = safeParse(row.data_json, {});
      const modules = db
        .prepare("SELECT * FROM syllabus_modules WHERE course_id = ? ORDER BY sort_order ASC")
        .all(row.id)
        .map((m) => ({
          id: m.id,
          moduleNo: m.module_no,
          title: m.title,
          hours: m.hours,
          marks: m.marks,
          isOpenEnded: Boolean(m.is_open_ended),
          units: safeParse(m.units_json, [])
        }));

      const modelPapers = db
        .prepare(
          "SELECT id, course_code, title, semester, pdf_page_start, pdf_page_end, total_questions, data_json FROM syllabus_model_papers WHERE version_code = ? AND (UPPER(course_code) = ? OR UPPER(course_code) = ?)"
        )
        .all(code, row.course_code.toUpperCase(), row.normalized_code.toUpperCase())
        .map((p) => safeParse(p.data_json, {}));

      const supplementary = db
        .prepare(
          "SELECT id, module_no, title, content_type, body, source_label, created_at FROM supplementary_content WHERE version_code = ? AND UPPER(course_code) = ? AND approved = 1 ORDER BY created_at DESC"
        )
        .all(code, row.course_code.toUpperCase());

      return {
        ...data,
        modules: modules.length ? modules : data.modules || [],
        modelPapers,
        supplementaryContent: supplementary
      };
    },

    listModelPapers({ version, semester, courseCode } = {}) {
      const code = resolveVersionCode(version);
      if (!code) return null;
      const clauses = ["version_code = ?"];
      const params = [code];
      if (semester && semester !== "all") {
        clauses.push("semester = ?");
        params.push(Number(semester));
      }
      if (courseCode) {
        clauses.push("UPPER(COALESCE(course_code, '')) LIKE ?");
        params.push(`%${String(courseCode).toUpperCase()}%`);
      }
      const rows = db
        .prepare(`SELECT * FROM syllabus_model_papers WHERE ${clauses.join(" AND ")} ORDER BY pdf_page_start ASC`)
        .all(...params);
      return {
        versionCode: code,
        papers: rows.map((r) => ({
          id: r.id,
          courseCode: r.course_code,
          title: r.title,
          semester: r.semester,
          pdfPageStart: r.pdf_page_start,
          pdfPageEnd: r.pdf_page_end,
          totalQuestions: r.total_questions,
          ...safeParse(r.data_json, {})
        }))
      };
    },

    getDiffReport() {
      if (!fs.existsSync(DIFF_REPORT_PATH)) return null;
      return safeParse(fs.readFileSync(DIFF_REPORT_PATH, "utf8"), null);
    },

    getAdminOverview() {
      const versions = this.listVersions();
      const mappings = this.listAdmissionMappings();
      const auditLogs = db
        .prepare("SELECT * FROM syllabus_audit_logs ORDER BY id DESC LIMIT 40")
        .all()
        .map((a) => ({
          id: a.id,
          actorUserId: a.actor_user_id,
          actorRole: a.actor_role,
          action: a.action,
          targetType: a.target_type,
          targetId: a.target_id,
          details: safeParse(a.details_json, {}),
          createdAt: a.created_at
        }));
      const flaggedCourses = db
        .prepare(
          "SELECT version_code, course_code, title, category, semester, pdf_page_start, pdf_page_end, status FROM syllabus_courses WHERE needs_manual_review = 1 ORDER BY version_code ASC, semester ASC, course_code ASC LIMIT 80"
        )
        .all();
      const userCount = db.prepare("SELECT COUNT(*) AS cnt FROM users").get()?.cnt || 0;
      const studentCount = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'").get()?.cnt || 0;
      const assignmentCount = db.prepare("SELECT COUNT(*) AS cnt FROM assignments").get()?.cnt || 0;
      const submissionCount = db.prepare("SELECT COUNT(*) AS cnt FROM assignment_submissions").get()?.cnt || 0;

      return {
        versions,
        mappings,
        flaggedCourses,
        diffReport: this.getDiffReport(),
        auditLogs,
        stats: { userCount, studentCount, assignmentCount, submissionCount }
      };
    }
  };
}
