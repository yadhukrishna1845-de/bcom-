import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../../src/data");

function readJson(filename) {
  const full = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(full, "utf8"));
}

export function seedDatabase(db, { hashPasswordFn } = {}) {
  const deptCount = db.prepare("SELECT COUNT(*) AS cnt FROM departments").get().cnt;
  if (deptCount === 0) {
    const departments = readJson("departments.json");
    const roles = readJson("roles.json");
    const labs = readJson("labs.json");
    const companies = readJson("companies.json");
    const financials = readJson("company-financials.json");
    const questions = readJson("company-questions.json");

    const insertDept = db.prepare(
      "INSERT OR REPLACE INTO departments (id, name, short_name, accent, role_count, lab_count, data_json) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    const insertRole = db.prepare(
      "INSERT OR REPLACE INTO roles (id, dept_id, title, career_level, min_salary_inr, data_json) VALUES (?, ?, ?, ?, ?, ?)"
    );
    const insertLab = db.prepare(
      "INSERT OR REPLACE INTO labs (id, dept_id, title, estimated_minutes, data_json) VALUES (?, ?, ?, ?, ?)"
    );
    const insertCompany = db.prepare(
      "INSERT OR REPLACE INTO companies (id, name, short_name, sector, company_type, statement_format, data_json, financials_json, questions_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    db.exec("BEGIN");
    try {
      for (const d of departments) {
        insertDept.run(
          d.id,
          d.name,
          d.shortName || d.name,
          d.accent || "blue",
          Number(d.roleCount) || 0,
          Number(d.labCount) || 0,
          JSON.stringify(d)
        );
      }
      for (const r of roles) {
        insertRole.run(
          r.id,
          r.deptId,
          r.title,
          r.careerLevel || "Entry",
          Number(r.salaryBands?.fresher?.min) || 0,
          JSON.stringify(r)
        );
      }
      for (const l of labs) {
        insertLab.run(
          l.id,
          l.deptId,
          l.title,
          Number(l.estimatedMinutes) || 15,
          JSON.stringify(l)
        );
      }
      for (const c of companies) {
        insertCompany.run(
          c.id,
          c.name,
          c.shortName || c.name,
          c.sector,
          c.companyType,
          c.statementFormat,
          JSON.stringify(c),
          JSON.stringify(financials[c.id] || {}),
          JSON.stringify(questions[c.id] || [])
        );
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  // Seed default ready-to-use demo student account if no users exist yet
  const userCount = db.prepare("SELECT COUNT(*) AS cnt FROM users").get().cnt;
  if (userCount === 0 && typeof hashPasswordFn === "function") {
    const now = new Date().toISOString();
    const res = db
      .prepare(
        "INSERT INTO users (email, password_hash, display_name, primary_track, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .run(
        "student@commercia.edu",
        hashPasswordFn("Commercia@123"),
        "Demo Student",
        "Accounting & Finance",
        "student",
        now,
        now
      );
    const userId = Number(res.lastInsertRowid);
    db.prepare(
      "INSERT INTO user_preferences (user_id, theme, selected_date_range, selected_category, show_welcome_message, updated_at) VALUES (?, 'light', 'all', 'all', 1, ?)"
    ).run(userId, now);
  }
}
