-- ============================================================================
-- COMMERCIA 4.0 — Campus to Corporate (University of Calicut B.Com Honours)
-- Complete Supabase PostgreSQL Schema + Indexes + Row Level Security (RLS)
-- ============================================================================

-- 1. Syllabus Versions (strictly isolated: 2024-25 vs 2026-27)
CREATE TABLE IF NOT EXISTS public.syllabus_versions (
  code TEXT PRIMARY KEY,
  version_label TEXT NOT NULL UNIQUE,
  order_no TEXT NOT NULL DEFAULT '',
  order_date TEXT NOT NULL DEFAULT '',
  effective_from_year INTEGER NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active',
  total_pdf_pages INTEGER NOT NULL DEFAULT 0,
  manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  verification_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  programme_meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  structure_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  evaluation_scheme_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  guidelines_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  online_courses_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  appendices_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Admission-Year → Syllabus Version Mappings (admin-verified)
CREATE TABLE IF NOT EXISTS public.admission_year_mappings (
  admission_year TEXT PRIMARY KEY,
  syllabus_version_code TEXT NOT NULL REFERENCES public.syllabus_versions(code),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  flagged_note TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pg_adm_map_ver ON public.admission_year_mappings(syllabus_version_code);

-- 3. Syllabus Courses (254 verified records: 123 in 2024-25 + 131 in 2026-27)
CREATE TABLE IF NOT EXISTS public.syllabus_courses (
  id TEXT PRIMARY KEY,
  version_code TEXT NOT NULL REFERENCES public.syllabus_versions(code) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  normalized_code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  specialization_or_group TEXT,
  semester INTEGER,
  credits INTEGER,
  hours_per_week INTEGER,
  total_hours INTEGER,
  record_type TEXT NOT NULL DEFAULT 'taught_course',
  pdf_name TEXT NOT NULL DEFAULT '',
  pdf_page_start INTEGER,
  pdf_page_end INTEGER,
  status TEXT NOT NULL DEFAULT 'complete',
  needs_manual_review BOOLEAN NOT NULL DEFAULT FALSE,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_pg_syl_courses_ver_sem ON public.syllabus_courses(version_code, semester, category);
CREATE INDEX IF NOT EXISTS idx_pg_syl_courses_code ON public.syllabus_courses(version_code, normalized_code);

-- 4. Syllabus Modules
CREATE TABLE IF NOT EXISTS public.syllabus_modules (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.syllabus_courses(id) ON DELETE CASCADE,
  version_code TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL,
  title TEXT NOT NULL,
  hours INTEGER,
  marks INTEGER,
  is_open_ended BOOLEAN NOT NULL DEFAULT FALSE,
  units_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_pg_syl_modules_course ON public.syllabus_modules(course_id, sort_order);

-- 5. Official Model Question Papers (31 in 2024-25 + 30 in 2026-27)
CREATE TABLE IF NOT EXISTS public.syllabus_model_papers (
  id TEXT PRIMARY KEY,
  version_code TEXT NOT NULL REFERENCES public.syllabus_versions(code) ON DELETE CASCADE,
  course_code TEXT,
  title TEXT NOT NULL,
  semester INTEGER,
  pdf_page_start INTEGER,
  pdf_page_end INTEGER,
  total_questions INTEGER NOT NULL DEFAULT 0,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_pg_syl_mqp_ver ON public.syllabus_model_papers(version_code, course_code);

-- 6. Career Catalog Tables
CREATE TABLE IF NOT EXISTS public.departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  accent TEXT NOT NULL,
  role_count INTEGER NOT NULL DEFAULT 0,
  lab_count INTEGER NOT NULL DEFAULT 0,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.roles (
  id TEXT PRIMARY KEY,
  dept_id TEXT NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  career_level TEXT NOT NULL,
  min_salary_inr INTEGER NOT NULL DEFAULT 0,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_pg_roles_dept ON public.roles(dept_id);

CREATE TABLE IF NOT EXISTS public.labs (
  id TEXT PRIMARY KEY,
  dept_id TEXT NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_pg_labs_dept ON public.labs(dept_id);

CREATE TABLE IF NOT EXISTS public.companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  sector TEXT NOT NULL,
  company_type TEXT NOT NULL,
  statement_format TEXT NOT NULL,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  financials_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 7. RAG Knowledge Chunks (354 indexed chunks across both syllabus versions)
CREATE TABLE IF NOT EXISTS public.knowledge_chunks (
  chunk_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  title TEXT NOT NULL,
  module TEXT NOT NULL,
  topic TEXT NOT NULL,
  level TEXT NOT NULL,
  jurisdiction_or_standard TEXT NOT NULL,
  effective_year TEXT NOT NULL,
  route TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pg_knowledge_mod ON public.knowledge_chunks(module, effective_year);

-- 8. Portal Users (non-sensitive profile mirror; password hashes stay on backend SQLite)
CREATE TABLE IF NOT EXISTS public.portal_users (
  id BIGINT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  primary_track TEXT NOT NULL DEFAULT 'Accounting & Finance',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Student Academic Profiles
CREATE TABLE IF NOT EXISTS public.student_academic_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES public.portal_users(id) ON DELETE CASCADE,
  admission_year TEXT NOT NULL DEFAULT '2026-27',
  syllabus_version_code TEXT NOT NULL DEFAULT 'uoc-bcom-hons-2026-27',
  semester INTEGER NOT NULL DEFAULT 1,
  pathway_id TEXT NOT NULL DEFAULT 'honours-4yr',
  major_subject TEXT NOT NULL DEFAULT 'Commerce (B.Com Honours)',
  minor_group TEXT NOT NULL DEFAULT '',
  minor_subgroup TEXT NOT NULL DEFAULT '',
  selected_electives_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  learning_language TEXT NOT NULL DEFAULT 'en',
  explanation_mode TEXT NOT NULL DEFAULT 'student',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Lesson Progress
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.portal_users(id) ON DELETE CASCADE,
  version_code TEXT NOT NULL,
  course_id TEXT NOT NULL DEFAULT '',
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL,
  topic_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'opened',
  mode_used TEXT NOT NULL DEFAULT 'student',
  language_used TEXT NOT NULL DEFAULT 'en',
  revision_count INTEGER NOT NULL DEFAULT 0,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, version_code, course_code, module_no, topic_key)
);
CREATE INDEX IF NOT EXISTS idx_pg_lesson_prog_user ON public.lesson_progress(user_id, version_code, course_code);

-- 11. Subject Lab Attempts
CREATE TABLE IF NOT EXISTS public.subject_lab_attempts (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.portal_users(id) ON DELETE CASCADE,
  version_code TEXT NOT NULL,
  lab_id TEXT NOT NULL,
  course_code TEXT NOT NULL DEFAULT '',
  module_no TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'easy',
  score NUMERIC NOT NULL DEFAULT 0,
  max_score NUMERIC NOT NULL DEFAULT 100,
  accuracy_pct INTEGER NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  answer_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  attempt_no INTEGER NOT NULL DEFAULT 1,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pg_subj_lab_user ON public.subject_lab_attempts(user_id, version_code, lab_id);

-- 12. Syllabus Practice Assessments
CREATE TABLE IF NOT EXISTS public.syllabus_assessments (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.portal_users(id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL,
  version_code TEXT NOT NULL,
  assessment_type TEXT NOT NULL,
  course_code TEXT NOT NULL DEFAULT '',
  module_no TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  total_marks NUMERIC NOT NULL,
  marks_obtained NUMERIC NOT NULL,
  percentage INTEGER NOT NULL,
  correct_count INTEGER NOT NULL DEFAULT 0,
  incorrect_count INTEGER NOT NULL DEFAULT 0,
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  breakdown_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_label TEXT NOT NULL DEFAULT 'COMMERCIA Practice Assessment',
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, attempt_id)
);
CREATE INDEX IF NOT EXISTS idx_pg_syl_assess_user ON public.syllabus_assessments(user_id, version_code, course_code);

-- 13. Assignments & Submissions
CREATE TABLE IF NOT EXISTS public.assignments (
  id BIGINT PRIMARY KEY,
  version_code TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL DEFAULT 'I',
  title TEXT NOT NULL,
  assignment_type TEXT NOT NULL DEFAULT 'short_written',
  objective TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  submission_format TEXT NOT NULL DEFAULT 'Text / Report',
  due_date TIMESTAMPTZ,
  max_marks INTEGER NOT NULL DEFAULT 20,
  rubric_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by BIGINT,
  approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assignment_submissions (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  assignment_id BIGINT NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES public.portal_users(id) ON DELETE CASCADE,
  content_text TEXT NOT NULL DEFAULT '',
  attachment_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted',
  ai_feedback_text TEXT NOT NULL DEFAULT '',
  instructor_feedback TEXT NOT NULL DEFAULT '',
  marks_awarded NUMERIC,
  reviewed_by BIGINT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_pg_assign_sub_assign ON public.assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_pg_assign_sub_user ON public.assignment_submissions(user_id);

-- 14. Supplementary Content & Governance Audit Logs
CREATE TABLE IF NOT EXISTS public.supplementary_content (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  version_code TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL DEFAULT 'I',
  title TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'note',
  body TEXT NOT NULL,
  source_label TEXT NOT NULL DEFAULT 'Faculty Supplementary Material',
  created_by BIGINT,
  approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.syllabus_audit_logs (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  actor_user_id BIGINT,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & DATA API GRANTS
-- Backend Express uses SUPABASE_SERVICE_ROLE_KEY (server-side only).
-- Public anon/authenticated roles can only read public syllabus/catalog tables.
-- ============================================================================
ALTER TABLE public.syllabus_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_year_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_model_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_academic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_lab_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplementary_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_audit_logs ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO service_role;

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'syllabus_versions', 'admission_year_mappings', 'syllabus_courses',
    'syllabus_modules', 'syllabus_model_papers', 'departments',
    'roles', 'labs', 'companies', 'assignments', 'supplementary_content'
  ] LOOP
    EXECUTE format('GRANT SELECT ON public.%I TO anon, authenticated', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "public_read_%s" ON public.%I', tbl, tbl);
    EXECUTE format('CREATE POLICY "public_read_%s" ON public.%I FOR SELECT TO anon, authenticated USING (TRUE)', tbl, tbl);
  END LOOP;
END $$;

-- Private tables: NO public anon/authenticated policies (service_role backend only)
