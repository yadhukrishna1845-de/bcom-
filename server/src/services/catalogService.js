export function createCatalogService(db) {
  return {
    listDepartments() {
      const rows = db.prepare("SELECT data_json FROM departments ORDER BY rowid ASC").all();
      return rows.map((r) => JSON.parse(r.data_json));
    },

    getDepartment(id) {
      const row = db.prepare("SELECT data_json FROM departments WHERE id = ?").get(id);
      if (!row) return null;
      const dept = JSON.parse(row.data_json);
      const deptRoles = db
        .prepare("SELECT data_json FROM roles WHERE dept_id = ? ORDER BY rowid ASC")
        .all(id)
        .map((r) => JSON.parse(r.data_json));
      const deptLabs = db
        .prepare("SELECT data_json FROM labs WHERE dept_id = ? ORDER BY rowid ASC")
        .all(id)
        .map((r) => JSON.parse(r.data_json));
      return { ...dept, roles: deptRoles, labs: deptLabs };
    },

    listRoles({ deptId, level } = {}) {
      let sql = "SELECT data_json FROM roles WHERE 1=1";
      const params = [];
      if (deptId && deptId !== "all") {
        sql += " AND dept_id = ?";
        params.push(deptId);
      }
      if (level && level !== "all") {
        sql += " AND career_level = ?";
        params.push(level);
      }
      sql += " ORDER BY rowid ASC";
      return db.prepare(sql).all(...params).map((r) => JSON.parse(r.data_json));
    },

    getRole(id) {
      const row = db.prepare("SELECT data_json FROM roles WHERE id = ?").get(id);
      return row ? JSON.parse(row.data_json) : null;
    },

    listLabs({ deptId } = {}) {
      if (deptId && deptId !== "all") {
        return db
          .prepare("SELECT data_json FROM labs WHERE dept_id = ? ORDER BY rowid ASC")
          .all(deptId)
          .map((r) => JSON.parse(r.data_json));
      }
      return db.prepare("SELECT data_json FROM labs ORDER BY rowid ASC").all().map((r) => JSON.parse(r.data_json));
    },

    getLab(id) {
      const row = db.prepare("SELECT data_json FROM labs WHERE id = ?").get(id);
      return row ? JSON.parse(row.data_json) : null;
    },

    listCompanies({ sector, type } = {}) {
      let sql = "SELECT data_json FROM companies WHERE 1=1";
      const params = [];
      if (sector && sector !== "ALL") {
        sql += " AND sector = ?";
        params.push(sector);
      }
      if (type && type !== "ALL") {
        sql += " AND company_type = ?";
        params.push(type);
      }
      sql += " ORDER BY name ASC";
      return db.prepare(sql).all(...params).map((r) => JSON.parse(r.data_json));
    },

    getCompany(id) {
      const row = db
        .prepare("SELECT data_json, financials_json, questions_json FROM companies WHERE id = ?")
        .get(id);
      if (!row) return null;
      return {
        company: JSON.parse(row.data_json),
        financials: JSON.parse(row.financials_json),
        questions: JSON.parse(row.questions_json)
      };
    },

    searchAll(query) {
      const q = `%${String(query || "").trim().toLowerCase()}%`;
      if (q === "%%") return [];
      const depts = db
        .prepare("SELECT id, name AS label FROM departments WHERE LOWER(name) LIKE ? LIMIT 3")
        .all(q)
        .map((r) => ({ id: r.id, label: r.label, type: "Department", path: `/departments/${r.id}` }));
      const roleHits = db
        .prepare("SELECT id, title AS label FROM roles WHERE LOWER(title) LIKE ? LIMIT 4")
        .all(q)
        .map((r) => ({ id: r.id, label: r.label, type: "Role", path: `/roles/${r.id}` }));
      const labHits = db
        .prepare("SELECT id, title AS label FROM labs WHERE LOWER(title) LIKE ? LIMIT 4")
        .all(q)
        .map((r) => ({ id: r.id, label: r.label, type: "Lab", path: `/labs/${r.id}` }));
      const compHits = db
        .prepare("SELECT id, name AS label FROM companies WHERE LOWER(name) LIKE ? OR LOWER(sector) LIKE ? LIMIT 4")
        .all(q, q)
        .map((r) => ({ id: r.id, label: r.label, type: "Company", path: `/companies/${r.id}` }));
      return [...depts, ...roleHits, ...labHits, ...compHits].slice(0, 10);
    }
  };
}
