import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  primary_track TEXT NOT NULL DEFAULT 'Accounting & Finance',
  role TEXT NOT NULL DEFAULT 'student',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id INTEGER PRIMARY KEY,
  theme TEXT NOT NULL DEFAULT 'light',
  selected_date_range TEXT NOT NULL DEFAULT 'all',
  selected_category TEXT NOT NULL DEFAULT 'all',
  show_welcome_message INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  accent TEXT NOT NULL,
  role_count INTEGER NOT NULL DEFAULT 0,
  lab_count INTEGER NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  dept_id TEXT NOT NULL,
  title TEXT NOT NULL,
  career_level TEXT NOT NULL,
  min_salary_inr INTEGER NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL,
  FOREIGN KEY (dept_id) REFERENCES departments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS labs (
  id TEXT PRIMARY KEY,
  dept_id TEXT NOT NULL,
  title TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  data_json TEXT NOT NULL,
  FOREIGN KEY (dept_id) REFERENCES departments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  sector TEXT NOT NULL,
  company_type TEXT NOT NULL,
  statement_format TEXT NOT NULL,
  data_json TEXT NOT NULL,
  financials_json TEXT NOT NULL,
  questions_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  role_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lab_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  lab_id TEXT NOT NULL,
  lab_name TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  score INTEGER NOT NULL,
  accuracy INTEGER NOT NULL DEFAULT 0,
  completion_pct INTEGER NOT NULL DEFAULT 100,
  hints_used INTEGER NOT NULL DEFAULT 0,
  time_taken_sec INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_lab_attempts_user ON lab_attempts(user_id, lab_id, difficulty);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  attempt_id TEXT NOT NULL,
  exam_id TEXT NOT NULL,
  exam_name TEXT NOT NULL,
  mode TEXT NOT NULL,
  net_score REAL NOT NULL,
  max_marks REAL NOT NULL,
  accuracy_pct INTEGER NOT NULL,
  normalized_pct INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  incorrect_count INTEGER NOT NULL,
  unattempted_count INTEGER NOT NULL,
  negative_marks_deducted REAL NOT NULL DEFAULT 0,
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  submitted_at TEXT NOT NULL,
  UNIQUE(user_id, attempt_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS company_case_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  company_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  completed_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_company_cases_user ON company_case_attempts(user_id, company_id);

CREATE TABLE IF NOT EXISTS career_finder_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  top_roles_json TEXT NOT NULL,
  top_departments_json TEXT NOT NULL,
  answers_json TEXT NOT NULL DEFAULT '{}',
  completed_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id TEXT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  dept_id TEXT NOT NULL DEFAULT '',
  score INTEGER,
  status TEXT NOT NULL DEFAULT 'Completed',
  path TEXT NOT NULL DEFAULT '/dashboard',
  timestamp TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_logs(user_id, timestamp DESC);

CREATE TABLE IF NOT EXISTS user_achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  achievement_id TEXT NOT NULL,
  unlocked_at TEXT NOT NULL,
  UNIQUE(user_id, achievement_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  page_context TEXT NOT NULL DEFAULT '/',
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chunk_id TEXT NOT NULL UNIQUE,
  source_id TEXT NOT NULL,
  title TEXT NOT NULL,
  module TEXT NOT NULL,
  topic TEXT NOT NULL,
  level TEXT NOT NULL,
  jurisdiction_or_standard TEXT NOT NULL,
  effective_year TEXT NOT NULL,
  route TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_knowledge_module ON knowledge_chunks(module, source_id);

-- === COMMERCIA 4.0 ACADEMIC & SYLLABUS ECOSYSTEM TABLES ===

CREATE TABLE IF NOT EXISTS syllabus_versions (
  code TEXT PRIMARY KEY,
  version_label TEXT NOT NULL UNIQUE,
  order_no TEXT NOT NULL DEFAULT '',
  order_date TEXT NOT NULL DEFAULT '',
  effective_from_year INTEGER NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  total_pdf_pages INTEGER NOT NULL DEFAULT 0,
  manifest_json TEXT NOT NULL,
  verification_json TEXT NOT NULL,
  programme_meta_json TEXT NOT NULL DEFAULT '{}',
  structure_json TEXT NOT NULL DEFAULT '{}',
  evaluation_scheme_json TEXT NOT NULL DEFAULT '{}',
  guidelines_json TEXT NOT NULL DEFAULT '{}',
  online_courses_json TEXT NOT NULL DEFAULT '{}',
  appendices_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admission_year_mappings (
  admission_year TEXT PRIMARY KEY,
  syllabus_version_code TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 0,
  flagged_note TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (syllabus_version_code) REFERENCES syllabus_versions(code)
);

CREATE TABLE IF NOT EXISTS syllabus_courses (
  id TEXT PRIMARY KEY,
  version_code TEXT NOT NULL,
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
  needs_manual_review INTEGER NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL,
  FOREIGN KEY (version_code) REFERENCES syllabus_versions(code) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_syl_courses_ver_sem ON syllabus_courses(version_code, semester, category);
CREATE INDEX IF NOT EXISTS idx_syl_courses_code ON syllabus_courses(version_code, normalized_code);

CREATE TABLE IF NOT EXISTS syllabus_modules (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  version_code TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL,
  title TEXT NOT NULL,
  hours INTEGER,
  marks INTEGER,
  is_open_ended INTEGER NOT NULL DEFAULT 0,
  units_json TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (course_id) REFERENCES syllabus_courses(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_syl_modules_course ON syllabus_modules(course_id, sort_order);

CREATE TABLE IF NOT EXISTS syllabus_model_papers (
  id TEXT PRIMARY KEY,
  version_code TEXT NOT NULL,
  course_code TEXT,
  title TEXT NOT NULL,
  semester INTEGER,
  pdf_page_start INTEGER,
  pdf_page_end INTEGER,
  total_questions INTEGER NOT NULL DEFAULT 0,
  data_json TEXT NOT NULL,
  FOREIGN KEY (version_code) REFERENCES syllabus_versions(code) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_syl_mqp_ver ON syllabus_model_papers(version_code, course_code);

CREATE TABLE IF NOT EXISTS student_academic_profiles (
  user_id INTEGER PRIMARY KEY,
  admission_year TEXT NOT NULL DEFAULT '2026-27',
  syllabus_version_code TEXT NOT NULL DEFAULT 'uoc-bcom-hons-2026-27',
  semester INTEGER NOT NULL DEFAULT 1,
  pathway_id TEXT NOT NULL DEFAULT 'honours-4yr',
  major_subject TEXT NOT NULL DEFAULT 'Commerce (B.Com Honours)',
  minor_group TEXT NOT NULL DEFAULT '',
  minor_subgroup TEXT NOT NULL DEFAULT '',
  selected_electives_json TEXT NOT NULL DEFAULT '[]',
  learning_language TEXT NOT NULL DEFAULT 'en',
  explanation_mode TEXT NOT NULL DEFAULT 'student',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  version_code TEXT NOT NULL,
  course_id TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL,
  topic_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'opened',
  mode_used TEXT NOT NULL DEFAULT 'student',
  language_used TEXT NOT NULL DEFAULT 'en',
  revision_count INTEGER NOT NULL DEFAULT 0,
  opened_at TEXT NOT NULL,
  completed_at TEXT,
  UNIQUE(user_id, version_code, course_code, module_no, topic_key),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_lesson_prog_user ON lesson_progress(user_id, version_code, course_code);

CREATE TABLE IF NOT EXISTS subject_lab_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  version_code TEXT NOT NULL,
  lab_id TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'easy',
  score REAL NOT NULL DEFAULT 0,
  max_score REAL NOT NULL DEFAULT 100,
  accuracy_pct INTEGER NOT NULL DEFAULT 0,
  passed INTEGER NOT NULL DEFAULT 0,
  answer_json TEXT NOT NULL DEFAULT '{}',
  feedback_json TEXT NOT NULL DEFAULT '{}',
  attempt_no INTEGER NOT NULL DEFAULT 1,
  completed_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subj_lab_user ON subject_lab_attempts(user_id, version_code, lab_id);

CREATE TABLE IF NOT EXISTS syllabus_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  attempt_id TEXT NOT NULL,
  version_code TEXT NOT NULL,
  assessment_type TEXT NOT NULL,
  course_code TEXT NOT NULL DEFAULT '',
  module_no TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  total_marks REAL NOT NULL,
  marks_obtained REAL NOT NULL,
  percentage INTEGER NOT NULL,
  correct_count INTEGER NOT NULL DEFAULT 0,
  incorrect_count INTEGER NOT NULL DEFAULT 0,
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  breakdown_json TEXT NOT NULL DEFAULT '{}',
  source_label TEXT NOT NULL DEFAULT 'COMMERCIA Practice Assessment',
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  submitted_at TEXT NOT NULL,
  UNIQUE(user_id, attempt_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_syl_assess_user ON syllabus_assessments(user_id, version_code, course_code);

CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version_code TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL DEFAULT 'I',
  title TEXT NOT NULL,
  assignment_type TEXT NOT NULL DEFAULT 'short_written',
  objective TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  submission_format TEXT NOT NULL DEFAULT 'Text / Report',
  due_date TEXT,
  max_marks INTEGER NOT NULL DEFAULT 20,
  rubric_json TEXT NOT NULL DEFAULT '[]',
  created_by INTEGER,
  approved INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assignment_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  content_text TEXT NOT NULL DEFAULT '',
  attachment_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted',
  ai_feedback_text TEXT NOT NULL DEFAULT '',
  instructor_feedback TEXT NOT NULL DEFAULT '',
  marks_awarded REAL,
  reviewed_by INTEGER,
  submitted_at TEXT NOT NULL,
  reviewed_at TEXT,
  FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_assign_sub_user ON assignment_submissions(user_id, assignment_id);

CREATE TABLE IF NOT EXISTS supplementary_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version_code TEXT NOT NULL,
  course_code TEXT NOT NULL,
  module_no TEXT NOT NULL DEFAULT 'I',
  title TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'note',
  body TEXT NOT NULL,
  source_label TEXT NOT NULL DEFAULT 'Faculty Supplementary Material',
  created_by INTEGER,
  approved INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS syllabus_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_user_id INTEGER,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
`;

export function createDatabase(dbPath = ":memory:") {
  if (dbPath !== ":memory:") {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  const db = new DatabaseSync(dbPath);
  if (dbPath !== ":memory:") {
    try {
      db.exec("PRAGMA journal_mode = WAL;");
    } catch {
      // Serverless /tmp filesystems may not support WAL; fall back to default journal mode
    }
  }
  db.exec(SCHEMA_SQL);
  return db;
}
