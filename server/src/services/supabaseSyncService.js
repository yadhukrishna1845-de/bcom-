/**
 * Syncs COMMERCIA's SQLite database (syllabus versions, mappings, courses, modules,
 * model question papers, career catalog, assignments, users & RAG chunks) to Supabase Postgres.
 */

function safeParse(str, fallback = null) {
  try {
    return typeof str === "string" ? JSON.parse(str) : str ?? fallback;
  } catch {
    return fallback;
  }
}

export function createSupabaseSyncService(db, supabaseClient) {
  return {
    getStatus() {
      return {
        configured: Boolean(supabaseClient?.configured),
        host: supabaseClient?.urlHost || null,
        mode: supabaseClient?.configured ? "sqlite+supabase" : "sqlite-only"
      };
    },

    async checkConnection() {
      if (!supabaseClient) return { configured: false, reachable: false, status: "not_configured" };
      return supabaseClient.ping();
    },

    async syncAllToSupabase() {
      if (!supabaseClient?.configured) {
        const err = new Error(
          "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to server/.env and run server/supabase/schema.sql in Supabase SQL Editor."
        );
        err.status = 503;
        err.code = "SUPABASE_NOT_CONFIGURED";
        err.isPublic = true;
        throw err;
      }

      const report = {};

      // 1. Syllabus versions
      const versions = db.prepare("SELECT * FROM syllabus_versions").all().map((r) => ({
        code: r.code,
        version_label: r.version_label,
        order_no: r.order_no,
        order_date: r.order_date,
        effective_from_year: r.effective_from_year,
        is_primary: Boolean(r.is_primary),
        status: r.status,
        total_pdf_pages: r.total_pdf_pages,
        manifest_json: safeParse(r.manifest_json, {}),
        verification_json: safeParse(r.verification_json, {}),
        programme_meta_json: safeParse(r.programme_meta_json, {}),
        structure_json: safeParse(r.structure_json, {}),
        evaluation_scheme_json: safeParse(r.evaluation_scheme_json, {}),
        guidelines_json: safeParse(r.guidelines_json, {}),
        online_courses_json: safeParse(r.online_courses_json, {}),
        appendices_json: safeParse(r.appendices_json, {}),
        updated_at: r.updated_at
      }));
      report.syllabus_versions = (await supabaseClient.upsertRows("syllabus_versions", versions, { onConflict: "code", batchSize: 10 })).upserted;

      // 2. Admission year mappings
      const mappings = db.prepare("SELECT * FROM admission_year_mappings").all().map((r) => ({
        admission_year: r.admission_year,
        syllabus_version_code: r.syllabus_version_code,
        is_verified: Boolean(r.is_verified),
        flagged_note: r.flagged_note,
        updated_by: r.updated_by,
        updated_at: r.updated_at
      }));
      report.admission_year_mappings = (await supabaseClient.upsertRows("admission_year_mappings", mappings, { onConflict: "admission_year" })).upserted;

      // 3. Syllabus courses
      const courses = db.prepare("SELECT * FROM syllabus_courses").all().map((r) => ({
        id: r.id,
        version_code: r.version_code,
        course_code: r.course_code,
        normalized_code: r.normalized_code,
        title: r.title,
        category: r.category,
        specialization_or_group: r.specialization_or_group,
        semester: r.semester,
        credits: r.credits,
        hours_per_week: r.hours_per_week,
        total_hours: r.total_hours,
        record_type: r.record_type,
        pdf_name: r.pdf_name,
        pdf_page_start: r.pdf_page_start,
        pdf_page_end: r.pdf_page_end,
        status: r.status,
        needs_manual_review: Boolean(r.needs_manual_review),
        data_json: safeParse(r.data_json, {})
      }));
      report.syllabus_courses = (await supabaseClient.upsertRows("syllabus_courses", courses, { onConflict: "id", batchSize: 30 })).upserted;

      // 4. Syllabus modules
      const modules = db.prepare("SELECT * FROM syllabus_modules").all().map((r) => ({
        id: r.id,
        course_id: r.course_id,
        version_code: r.version_code,
        course_code: r.course_code,
        module_no: r.module_no,
        title: r.title,
        hours: r.hours,
        marks: r.marks,
        is_open_ended: Boolean(r.is_open_ended),
        units_json: safeParse(r.units_json, []),
        sort_order: r.sort_order
      }));
      report.syllabus_modules = (await supabaseClient.upsertRows("syllabus_modules", modules, { onConflict: "id", batchSize: 50 })).upserted;

      // 5. Model question papers
      const papers = db.prepare("SELECT * FROM syllabus_model_papers").all().map((r) => ({
        id: r.id,
        version_code: r.version_code,
        course_code: r.course_code,
        title: r.title,
        semester: r.semester,
        pdf_page_start: r.pdf_page_start,
        pdf_page_end: r.pdf_page_end,
        total_questions: r.total_questions,
        data_json: safeParse(r.data_json, {})
      }));
      report.syllabus_model_papers = (await supabaseClient.upsertRows("syllabus_model_papers", papers, { onConflict: "id", batchSize: 20 })).upserted;

      // 6. Career catalog
      const depts = db.prepare("SELECT * FROM departments").all().map((r) => ({
        id: r.id, name: r.name, short_name: r.short_name, accent: r.accent,
        role_count: r.role_count, lab_count: r.lab_count, data_json: safeParse(r.data_json, {})
      }));
      report.departments = (await supabaseClient.upsertRows("departments", depts, { onConflict: "id" })).upserted;

      const roles = db.prepare("SELECT * FROM roles").all().map((r) => ({
        id: r.id, dept_id: r.dept_id, title: r.title, career_level: r.career_level,
        min_salary_inr: r.min_salary_inr, data_json: safeParse(r.data_json, {})
      }));
      report.roles = (await supabaseClient.upsertRows("roles", roles, { onConflict: "id", batchSize: 40 })).upserted;

      const labs = db.prepare("SELECT * FROM labs").all().map((r) => ({
        id: r.id, dept_id: r.dept_id, title: r.title,
        estimated_minutes: r.estimated_minutes, data_json: safeParse(r.data_json, {})
      }));
      report.labs = (await supabaseClient.upsertRows("labs", labs, { onConflict: "id" })).upserted;

      const companies = db.prepare("SELECT * FROM companies").all().map((r) => ({
        id: r.id, name: r.name, short_name: r.short_name, sector: r.sector,
        company_type: r.company_type, statement_format: r.statement_format,
        data_json: safeParse(r.data_json, {}),
        financials_json: safeParse(r.financials_json, {}),
        questions_json: safeParse(r.questions_json, [])
      }));
      report.companies = (await supabaseClient.upsertRows("companies", companies, { onConflict: "id", batchSize: 10 })).upserted;

      // 7. Knowledge chunks (RAG)
      const chunks = db.prepare("SELECT * FROM knowledge_chunks").all().map((r) => ({
        chunk_id: r.chunk_id, source_id: r.source_id, title: r.title, module: r.module,
        topic: r.topic, level: r.level, jurisdiction_or_standard: r.jurisdiction_or_standard,
        effective_year: r.effective_year, route: r.route, content: r.content, updated_at: r.updated_at
      }));
      report.knowledge_chunks = (await supabaseClient.upsertRows("knowledge_chunks", chunks, { onConflict: "chunk_id", batchSize: 50 })).upserted;

      // 8. Assignments & non-sensitive user metadata (never sync password hashes!)
      const users = db.prepare("SELECT id, email, display_name, primary_track, role, created_at, updated_at FROM users").all();
      report.portal_users = (await supabaseClient.upsertRows("portal_users", users, { onConflict: "id" })).upserted;

      const assigns = db.prepare("SELECT * FROM assignments").all().map((r) => ({
        id: r.id, version_code: r.version_code, course_code: r.course_code, module_no: r.module_no,
        title: r.title, assignment_type: r.assignment_type, objective: r.objective,
        instructions: r.instructions, submission_format: r.submission_format, due_date: r.due_date,
        max_marks: r.max_marks, rubric_json: safeParse(r.rubric_json, []),
        created_by: r.created_by, approved: Boolean(r.approved), created_at: r.created_at
      }));
      report.assignments = (await supabaseClient.upsertRows("assignments", assigns, { onConflict: "id" })).upserted;

      return {
        syncedAt: new Date().toISOString(),
        host: supabaseClient.urlHost,
        counts: report
      };
    }
  };
}
